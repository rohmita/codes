#!/usr/bin/env python3
"""
svgtool — memeriksa dan mengekspor SVG.

  python3 svgtool.py check file.svg [--frames 6] [--scale 1]
      1) lint struktur (xmlns, viewBox, width/height, <title>, font, emoji, ukuran huruf, animasi)
      2) cek geometri teks di browser: keluar kanvas, saling tumpang tindih, keluar dari kotaknya
      3) pratinjau PNG keadaan statis  -> file.preview.png
      4) bila beranimasi: lembar frame  -> file.frames.png
  python3 svgtool.py export file.svg --png out.png [--width 1920] [--at 2.5]
  python3 svgtool.py export file.svg --mp4 out.mp4 [--fps 30] [--duration 8] [--loops 1] [--width 1280]
  python3 svgtool.py export file.svg --gif out.gif [--fps 15] [--width 800]

Butuh: playwright + chromium (untuk cek geometri, frame, video), ffmpeg (video/GIF),
Pillow (lembar frame). Tanpa playwright, PNG statis dibuat dengan rsvg-convert bila ada.
"""
from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = "{http://www.w3.org/2000/svg}"
SMIL = ("animate", "animateTransform", "animateMotion", "set", "animateColor")
EMOJI = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF\uFE0F]")


# ------------------------------------------------------------------ util
def _num(v, default=None):
    if v is None:
        return default
    m = re.match(r"\s*([-+]?\d*\.?\d+)", str(v))
    return float(m.group(1)) if m else default


def svg_size(root):
    """(w, h) tampilan dalam px dan viewBox (x, y, w, h)."""
    vb = root.get("viewBox")
    vbt = None
    if vb:
        parts = [float(p) for p in re.split(r"[\s,]+", vb.strip()) if p]
        if len(parts) == 4:
            vbt = tuple(parts)
    w, h = root.get("width"), root.get("height")
    pw = _num(w) if w and "%" not in w else None
    ph = _num(h) if h and "%" not in h else None
    if pw and ph:
        return pw, ph, vbt
    if vbt:
        if pw:
            return pw, pw * vbt[3] / vbt[2], vbt
        if ph:
            return ph * vbt[2] / vbt[3], ph, vbt
        scale = 1280 / vbt[2] if vbt[2] < 600 or vbt[2] > 2400 else 1
        return vbt[2] * scale, vbt[3] * scale, vbt
    return pw or 800, ph or 600, vbt


# ------------------------------------------------------------------ lint
def lint(path):
    E, W, I = [], [], []
    raw = Path(path).read_text(encoding="utf-8", errors="replace")
    try:
        root = ET.fromstring(raw.encode("utf-8"))
    except ET.ParseError as e:
        E.append(f"XML tidak valid: {e} (cek tag tidak tertutup, '&' yang belum jadi &amp;, prefix xlink tanpa xmlns:xlink)")
        return E, W, I, None
    if root.tag != NS + "svg":
        E.append("Elemen akar bukan <svg> dengan xmlns=\"http://www.w3.org/2000/svg\" — tidak akan tampil bila dibuka langsung.")
        return E, W, I, root
    if not root.get("viewBox"):
        W.append("Tidak ada viewBox — SVG tidak bisa diskalakan dengan benar.")
    if not root.get("width") or not root.get("height"):
        W.append("Tidak ada width/height — PowerPoint/Word/Canva bisa menampilkannya terlalu kecil/besar.")
    kids = [c.tag for c in root]
    if NS + "title" not in kids:
        W.append("Tidak ada <title> — tambahkan judul singkat untuk aksesibilitas.")
    if NS + "desc" not in kids:
        I.append("Tidak ada <desc> (opsional, deskripsi untuk pembaca layar).")
    ids = {}
    fonts = set()
    sizes = []
    smil = 0
    for el in root.iter():
        tag = el.tag.replace(NS, "")
        if el.get("id"):
            ids[el.get("id")] = ids.get(el.get("id"), 0) + 1
        if tag == "foreignObject":
            W.append("<foreignObject> tidak didukung PowerPoint/rsvg/Inkscape — pakai <text>/<tspan>.")
        if tag == "script":
            W.append("<script> diabaikan di <img>, PowerPoint, dan banyak LMS — jangan andalkan JS.")
        if tag == "image":
            href = el.get("href") or el.get("{http://www.w3.org/1999/xlink}href") or ""
            if href and not href.startswith("data:"):
                W.append(f"<image> merujuk berkas luar '{href[:60]}' — gambar hilang bila SVG dipindah; sematkan sebagai data URI atau gambar ulang dengan vektor.")
        if tag in SMIL:
            smil += 1
        ff = el.get("font-family")
        if ff:
            fonts.add(ff)
        st = el.get("style") or ""
        m = re.search(r"font-family\s*:\s*([^;]+)", st)
        if m:
            fonts.add(m.group(1))
        fs = el.get("font-size") or (re.search(r"font-size\s*:\s*([\d.]+)", st) or [None, None])[1]
        if fs and _num(fs):
            sizes.append(_num(fs))
        if tag in ("text", "tspan") and el.text and EMOJI.search(el.text):
            W.append(f"Emoji di teks '{el.text.strip()[:30]}' — tampilannya berbeda tiap perangkat; ganti dengan ikon vektor.")
    style_text = " ".join((s.text or "") for s in root.iter(NS + "style"))
    for m in re.finditer(r"font-family\s*:\s*([^;}]+)", style_text):
        fonts.add(m.group(1))
    dup = [k for k, v in ids.items() if v > 1]
    if dup:
        W.append(f"id ganda: {', '.join(dup[:8])} — animasi/rujukan bisa salah sasaran.")
    generic = ("sans-serif", "serif", "monospace", "system-ui", "cursive")
    if not fonts:
        W.append("Tidak ada font-family — set di <svg font-family=\"..., sans-serif\">.")
    elif not any(any(g in f for g in generic) for f in fonts):
        W.append("font-family tanpa fallback generik (mis. sans-serif) — bisa jatuh ke font serif bawaan.")
    pw, ph, vb = svg_size(root)
    if sizes and vb:
        k = 1280.0 / vb[2]
        small = [s for s in sizes if s * k < 12]
        if small:
            W.append(f"Ada teks sangat kecil (font-size {min(small):g} pada viewBox lebar {vb[2]:g} ≈ {min(small) * k:.0f}px "
                     f"di layar 1280px) — sulit terbaca di slide/proyektor.")
    css_anim = "@keyframes" in style_text
    animated = bool(smil or css_anim)
    if animated and "prefers-reduced-motion" not in style_text:
        I.append("Animasi tanpa aturan prefers-reduced-motion (disarankan, lihat references/animation-patterns.md).")
    kb = len(raw.encode("utf-8")) / 1024
    if kb > 600:
        W.append(f"Ukuran berkas {kb:.0f} KB — besar untuk SVG; sederhanakan path atau hapus metadata editor.")
    kinds = ([f"SMIL ({smil} elemen)"] if smil else []) + (["CSS @keyframes"] if css_anim else [])
    vbs = " ".join(f"{v:g}" for v in vb) if vb else "-"
    I.append(f"Ukuran tampilan {pw:g}×{ph:g}px; viewBox {vbs}; {kb:.1f} KB; animasi: {' + '.join(kinds) or 'tidak ada'}")
    return E, W, I, root


# ------------------------------------------------------------------ browser
JS_STATIC = """
() => {
  const svg = document.documentElement;
  document.querySelectorAll('animate,animateTransform,animateMotion,set,animateColor').forEach(e => e.remove());
  const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  st.textContent = '*{animation:none!important;transition:none!important}';
  svg.appendChild(st);
}
"""

JS_DURATION = """
() => {
  const parse = v => { if (!v) return 0; v = String(v).trim();
    if (/ms$/.test(v)) return parseFloat(v); if (/s$/.test(v)) return parseFloat(v) * 1000;
    if (/min$/.test(v)) return parseFloat(v) * 60000; const n = parseFloat(v); return isNaN(n) ? 0 : n * 1000; };
  let T = 0;
  for (const a of document.getAnimations()) {
    const t = a.effect.getTiming();
    T = Math.max(T, (t.delay || 0) + (typeof t.duration === 'number' ? t.duration : 0));
  }
  for (const el of document.querySelectorAll('animate,animateTransform,animateMotion,set,animateColor')) {
    let d = 0;
    try { d = el.getSimpleDuration() * 1000; } catch (e) { d = parse(el.getAttribute('dur')); }
    let b = 0; const bs = el.getAttribute('begin');
    if (bs && /^[\\d.]+(ms|s)?$/.test(bs.trim())) b = parse(bs);
    T = Math.max(T, b + d);
  }
  return T / 1000;
}
"""

JS_SEEK = """
(t) => {
  const svg = document.documentElement;
  if (svg.pauseAnimations) { svg.pauseAnimations(); svg.setCurrentTime(t); }
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
}
"""

JS_GEOMETRY = """
() => {
  const svg = document.documentElement;
  const root = svg.getScreenCTM().inverse();
  const vbb = svg.viewBox && svg.viewBox.baseVal;
  const VB = (vbb && vbb.width) ? {x: vbb.x, y: vbb.y, w: vbb.width, h: vbb.height}
                                : {x: 0, y: 0, w: svg.width.baseVal.value, h: svg.height.baseVal.value};
  const skip = el => el.closest('defs, marker, clipPath, mask, symbol, pattern');
  const hidden = el => { for (let p = el; p && p !== svg.parentNode; p = p.parentElement) {
      const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return true; }
    return false; };
  const mat = el => root.multiply(el.getScreenCTM());
  const box = el => { const b = el.getBBox(); const m = mat(el);
    const P = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]
      .map(([x, y]) => new DOMPoint(x, y).matrixTransform(m));
    const xs = P.map(p => p.x), ys = P.map(p => p.y);
    return {x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys)}; };
  const texts = [...svg.querySelectorAll('text')].filter(t => !skip(t) && !hidden(t) && t.textContent.trim())
    .map(t => ({el: t, s: t.textContent.trim().replace(/\\s+/g, ' ').slice(0, 50), ...box(t)}));
  const vbArea = VB.w * VB.h;
  const shapes = [...svg.querySelectorAll('rect,circle,ellipse,polygon,path')].filter(s => {
    if (skip(s) || hidden(s)) return false;
    const f = getComputedStyle(s).fill; if (!f || f === 'none' || f === 'transparent') return false;
    const fo = parseFloat(getComputedStyle(s).fillOpacity); if (fo === 0) return false;
    return true; }).map(s => ({el: s, ...box(s)})).filter(s => (s.x1 - s.x0) * (s.y1 - s.y0) < vbArea * 0.9);
  const inFill = (s, x, y) => { const p = new DOMPoint(x, y).matrixTransform(mat(s.el).inverse());
    try { return s.el.isPointInFill(p); } catch (e) { return x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1; } };
  const out = {outside: [], overlap: [], overflow: [], ntext: texts.length, vb: VB};
  for (const t of texts) {
    const o = Math.max(VB.x - t.x0, VB.y - t.y0, t.x1 - (VB.x + VB.w), t.y1 - (VB.y + VB.h));
    if (o > 1) out.outside.push([t.s, Math.round(o)]);
  }
  const shrink = t => { const h = t.y1 - t.y0; return {x0: t.x0 + 1, x1: t.x1 - 1, y0: t.y0 + h * 0.14, y1: t.y1 - h * 0.14}; };
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = shrink(texts[i]), b = shrink(texts[j]);
    const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w <= 0 || h <= 0) continue;
    const area = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
    if (area > 0 && (w * h) / area > 0.10) out.overlap.push([texts[i].s, texts[j].s]);
  }
  for (const t of texts) {
    const cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2, ta = (t.x1 - t.x0) * (t.y1 - t.y0);
    let best = null, bestA = Infinity;
    for (const s of shapes) {
      if (cx < s.x0 || cx > s.x1 || cy < s.y0 || cy > s.y1) continue;
      const a = (s.x1 - s.x0) * (s.y1 - s.y0);
      if (a <= ta * 0.6 || a >= bestA) continue;
      if (!inFill(s, cx, cy)) continue;
      best = s; bestA = a;
    }
    if (!best) continue;
    const h = t.y1 - t.y0, sides = [];
    if (!inFill(best, t.x0 + 1, cy)) sides.push('kiri');
    if (!inFill(best, t.x1 - 1, cy)) sides.push('kanan');
    if (!inFill(best, cx, t.y0 + h * 0.2)) sides.push('atas');
    if (!inFill(best, cx, t.y1 - h * 0.2)) sides.push('bawah');
    if (sides.length) out.overflow.push([t.s, sides.join('/'), best.el.tagName]);
  }
  return out;
}
"""


class Browser:
    def __init__(self, path, scale=1.0, width=None):
        from playwright.sync_api import sync_playwright
        root = ET.parse(path).getroot()
        self.w, self.h, _ = svg_size(root)
        self.scale = (width / self.w) if width else scale
        self._pw = sync_playwright().start()
        try:
            self.browser = self._pw.chromium.launch()
        except Exception:
            self.browser = self._pw.chromium.launch(channel="chrome")
        self.url = Path(path).resolve().as_uri()

    def page(self, static=False):
        pg = self.browser.new_page(viewport={"width": max(1, round(self.w)), "height": max(1, round(self.h))},
                                   device_scale_factor=self.scale)
        pg.goto(self.url)
        pg.evaluate("() => document.fonts ? document.fonts.ready : null")
        if static:
            pg.evaluate(JS_STATIC)
        pg.wait_for_timeout(60)
        return pg

    def shot(self, pg, out, t=None, jpeg=False):
        if t is not None:
            pg.evaluate(JS_SEEK, t)
            pg.wait_for_timeout(15)
        kw = {"type": "jpeg", "quality": 92} if jpeg else {"type": "png"}
        pg.screenshot(path=str(out), clip={"x": 0, "y": 0, "width": self.w, "height": self.h}, **kw)

    def close(self):
        self.browser.close()
        self._pw.stop()


def have_playwright():
    try:
        import playwright  # noqa: F401
        return True
    except Exception:
        return False


def rsvg_png(path, out, width=None):
    exe = shutil.which("rsvg-convert")
    if not exe:
        return False
    cmd = [exe, str(path), "-o", str(out)]
    if width:
        cmd[1:1] = ["-w", str(int(width))]
    return subprocess.run(cmd, capture_output=True).returncode == 0


def contact_sheet(frames, out, cols=3):
    from PIL import Image, ImageDraw, ImageFont
    ims = [Image.open(f).convert("RGB") for f, _ in frames]
    w, h = ims[0].size
    tw = min(w, 640)
    th = round(h * tw / w)
    rows = (len(ims) + cols - 1) // cols
    pad, lab = 10, 26
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + pad + lab) + pad), "#E5E7EB")
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 16)
    except Exception:
        font = ImageFont.load_default()
    for i, (im, (_, t)) in enumerate(zip(ims, frames)):
        r, c = divmod(i, cols)
        x, y = pad + c * (tw + pad), pad + r * (th + pad + lab)
        sheet.paste(im.resize((tw, th)), (x, y + lab))
        d.text((x + 2, y + 4), f"t = {t:.2f} s", fill="#111827", font=font)
    sheet.save(out)


# ------------------------------------------------------------------ perintah
def cmd_check(a):
    path = Path(a.file)
    E, W, I, root = lint(path)
    stem = path.with_suffix("")
    report = {"geom": None}
    animated = False
    if root is not None and not E:
        style_text = " ".join((s.text or "") for s in root.iter(NS + "style"))
        animated = "@keyframes" in style_text or any(True for t in SMIL for _ in root.iter(NS + t))
        if have_playwright():
            try:
                br = Browser(path, scale=a.scale)
                pg = br.page(static=True)
                report["geom"] = pg.evaluate(JS_GEOMETRY)
                br.shot(pg, f"{stem}.preview.png")
                pg.close()
                I.append(f"Pratinjau statis: {stem}.preview.png")
                if animated:
                    pg = br.page()
                    T = pg.evaluate(JS_DURATION) or 6.0
                    n = max(2, a.frames)
                    frames = []
                    tmp = Path(tempfile.mkdtemp())
                    for k in range(n):
                        t = T * (k + 0.5) / n
                        f = tmp / f"f{k}.png"
                        br.shot(pg, f, t)
                        frames.append((f, t))
                    contact_sheet(frames, f"{stem}.frames.png")
                    shutil.rmtree(tmp, ignore_errors=True)
                    I.append(f"Durasi satu putaran ≈ {T:.2f} s; lembar frame: {stem}.frames.png")
                br.close()
            except Exception as e:
                W.append(f"Cek browser gagal ({type(e).__name__}: {str(e)[:160]}) — periksa pratinjau secara manual.")
                if rsvg_png(path, f"{stem}.preview.png"):
                    I.append(f"Pratinjau (rsvg): {stem}.preview.png")
        else:
            W.append("playwright tidak tersedia — cek geometri teks dilewati.")
            if rsvg_png(path, f"{stem}.preview.png"):
                I.append(f"Pratinjau (rsvg, tanpa animasi/CSS penuh): {stem}.preview.png")
    g = report["geom"]
    if g:
        for s, o in g["outside"]:
            E.append(f"Teks keluar kanvas ±{o}px: “{s}” — perbesar viewBox/margin atau geser.")
        for s1, s2 in g["overlap"][:25]:
            W.append(f"Teks bertumpuk: “{s1}” ↔ “{s2}”")
        if len(g["overlap"]) > 25:
            W.append(f"... dan {len(g['overlap']) - 25} pasangan tumpang tindih lainnya")
        for s, side, tag in g["overflow"][:25]:
            W.append(f"Teks keluar dari bentuknya ({tag}, sisi {side}): “{s}” — perlebar bentuk atau bungkus teks.")
        I.append(f"{g['ntext']} elemen teks diperiksa di browser (keadaan statis, tanpa animasi).")
    print(f"== svgtool check: {path.name}")
    for tag, items in (("GALAT", E), ("PERINGATAN", W), ("INFO", I)):
        for it in items:
            print(f"[{tag}] {it}")
    verdict = "PERLU DIPERBAIKI" if E or (g and (g["overlap"] or g["overflow"])) else (
        "OK (cek juga peringatan & lihat pratinjau)" if W else "OK — lihat pratinjau untuk cek visual")
    print(f"== Hasil: {verdict}")
    return 1 if E else 0


def cmd_export(a):
    path = Path(a.file)
    if not (a.png or a.mp4 or a.gif):
        print("Pilih minimal satu: --png, --mp4, --gif")
        return 2
    if not have_playwright():
        if a.png and rsvg_png(path, a.png, a.width):
            print(f"PNG (rsvg): {a.png}")
            return 0
        print("playwright tidak tersedia; ekspor video/GIF butuh playwright + chromium.")
        return 1
    if a.png:
        br = Browser(path, width=a.width)
        pg = br.page(static=a.at is None)
        br.shot(pg, a.png, a.at)
        br.close()
        print(f"PNG: {a.png}")
    for out, kind in ((a.mp4, "mp4"), (a.gif, "gif")):
        if not out:
            continue
        if not shutil.which("ffmpeg"):
            print("ffmpeg tidak ditemukan.")
            return 1
        width = a.width or (1280 if kind == "mp4" else 800)
        br = Browser(path, width=width)
        pg = br.page()
        T = a.duration or (pg.evaluate(JS_DURATION) or 6.0)
        total = T * (a.loops or 1)
        fps = a.fps or (30 if kind == "mp4" else 15)
        n = max(1, round(total * fps))
        tmp = Path(tempfile.mkdtemp())
        for i in range(n):
            br.shot(pg, tmp / f"f{i:05d}.jpg", (i / fps) % T if T else 0, jpeg=True)
        br.close()
        if kind == "mp4":
            cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(tmp / "f%05d.jpg"),
                   "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "veryfast",
                   "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)]
        else:
            cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(tmp / "f%05d.jpg"),
                   "-vf", "split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4",
                   "-loop", "0", str(out)]
        r = subprocess.run(cmd, capture_output=True, text=True)
        shutil.rmtree(tmp, ignore_errors=True)
        if r.returncode:
            print(r.stderr[-800:])
            return 1
        print(f"{kind.upper()}: {out}  ({total:.2f} s, {fps} fps, lebar {width}px)")
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check", help="lint + cek geometri + pratinjau")
    c.add_argument("file")
    c.add_argument("--frames", type=int, default=6, help="jumlah frame di lembar frame (animasi)")
    c.add_argument("--scale", type=float, default=1.0, help="skala pratinjau (1 = ukuran asli)")
    e = sub.add_parser("export", help="ekspor PNG / MP4 / GIF")
    e.add_argument("file")
    e.add_argument("--png")
    e.add_argument("--mp4")
    e.add_argument("--gif")
    e.add_argument("--width", type=int, help="lebar keluaran px")
    e.add_argument("--at", type=float, help="PNG pada detik ke-t animasi (default: keadaan statis)")
    e.add_argument("--fps", type=int)
    e.add_argument("--duration", type=float, help="durasi satu putaran (default: deteksi otomatis)")
    e.add_argument("--loops", type=int, default=1, help="berapa putaran direkam")
    a = ap.parse_args()
    sys.exit(cmd_check(a) if a.cmd == "check" else cmd_export(a))


if __name__ == "__main__":
    main()
