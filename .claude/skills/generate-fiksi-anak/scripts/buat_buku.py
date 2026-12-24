#!/usr/bin/env python3
"""Rakit naskah.md menjadi buku cerita: HTML mandiri, PDF A4 mendatar, dan pratinjau.

Pakai: python3 buat_buku.py naskah.md [--out FOLDER] [--chrome PATH]
Hanya butuh Python 3.8+ dan Chrome/Chromium (untuk PDF, pemeriksaan, pratinjau).
"""
import argparse, base64, html, json, os, pathlib, re, shutil, subprocess, sys, tempfile

FONTS = pathlib.Path(__file__).resolve().parent.parent / "assets" / "fonts"
WARNA = "biru kuning malam abu hijau jingga putih".split()
JENIS = "cerita gambar tabel aktivitas catatan".split()

CSS = """
@page{size:297mm 210mm;margin:0}*{box-sizing:border-box;margin:0}
body{background:#d5dee6;font-family:Andika,sans-serif;color:#14263b;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.w{container-type:inline-size;width:min(1100px,100%);margin:0 auto;padding:24px 0}
.p{position:relative;width:100cqw;height:70.707cqw;margin-bottom:24px;overflow:hidden;padding:6cqw 7cqw;font-size:2.45cqw;line-height:1.5;display:flex;flex-direction:column}
.big,h1,h2{font-family:Baloo,sans-serif;font-weight:800;line-height:1.05;text-wrap:balance}
.big{font-size:9.6cqw;margin-bottom:auto}.t{width:74cqw;margin-left:auto;font-size:3.05cqw;line-height:1.42}.t p+p{margin-top:.55em}
.no{position:absolute;left:7cqw;bottom:5.4cqw;font-weight:700}
.biru{background:#8fd0f2}.kuning{background:#ffd152}.malam{background:#1c2f57;color:#fff}.abu{background:#b9c3cd}.hijau{background:#9bdcb0}.jingga{background:#ffae7a}.putih{background:#fff}
.cover,.gbr{padding:0;background:#ffd152}.p img{width:100%;height:49cqw;object-fit:cover;object-position:50% 45%;display:block;flex:none}
.ct{padding:2.6cqw 6cqw}.cover h1{font-size:var(--j,7.4cqw)}.cover p{font-size:2.5cqw}
.polos{justify-content:center}.polos h1{font-size:13cqw}.polos p{font-size:3.4cqw;margin-top:2cqw}
.gbr{background:#fff}
h2{font-size:5.6cqw;margin-bottom:2.4cqw}
table{border-collapse:collapse;width:100%;font-size:2.3cqw}td,tr th{padding:1.35cqw 1.4cqw;text-align:left;border-bottom:2px solid #14263b}td.ya{background:#9bdcb0;color:#14263b}td.tidak{background:#ffd9c2;color:#14263b}
.main{gap:2cqw;font-size:2.2cqw}.main h2{margin:0}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:1.4cqw}ul li{line-height:1.35;background:#fff;color:#14263b;padding:2.2cqw 1.6cqw;font-weight:700;border-radius:1cqw}.kecil{font-size:1.75cqw;margin-top:auto}
.ortu{font-size:1.95cqw}.ortu>p{margin-bottom:.7em}ol{padding-left:1.4em;margin-bottom:1em}ol li{margin:.25em 0}.ortu ul{display:block;list-style:disc;padding-left:1.4em;margin-bottom:1em}.ortu ul li{background:none;color:inherit;padding:0;font-weight:400;margin:.25em 0}
@media print,(min-width:701px){.p.cover img{flex:1 1 0;min-height:0}.gbr{flex-direction:row}.p.gbr img{width:56cqw;height:100%}.gbr .t{width:44cqw;margin:0;padding:6cqw 4cqw 0}.gbr .no{left:auto;right:5cqw}}
@media screen and (max-width:700px){.w{padding:0}.p{height:auto;min-height:82vh;margin:0;padding:32px 24px 64px;font-size:20px}.big{font-size:52px;padding-bottom:32px;overflow-wrap:anywhere}.t,.gbr .t{width:auto;margin:0;font-size:20px}.gbr .t{padding:24px 24px 72px}.no{left:24px;bottom:20px}.cover,.gbr{padding:0;min-height:0}.p img{height:auto}.ct{padding:24px}.cover h1{font-size:44px}.cover p{font-size:19px}h2{font-size:36px;margin-bottom:16px}table{font-size:16px}td,tr th{padding:10px 8px}.main,.ortu{font-size:18px;gap:18px}ul{grid-template-columns:1fr 1fr;gap:10px}ul li{padding:14px}.kecil{font-size:16px}}
@media print{body{background:none}.w{width:297mm;padding:0}.p{width:297mm;height:210mm;margin:0;break-after:page}.p:last-child{break-after:auto}}
"""

# Dijalankan di salinan sementara: ukur luapan dan himpitan tiap halaman.
CEK = """<script>document.fonts.ready.then(()=>{const r=[];document.querySelectorAll('.p').forEach((p,i)=>{
const b=p.getBoundingClientRect(),pb=parseFloat(getComputedStyle(p).paddingBottom)||0;let low=0;
p.querySelectorAll('p,li,td,th,h1,h2').forEach(e=>{low=Math.max(low,e.getBoundingClientRect().bottom)});
const batas=b.bottom-(pb||b.width*.02)+2;if(low>batas)r.push([i,'teks melewati batas bawah '+Math.round(low-batas)+'px']);
const g=p.querySelector('.big'),t=p.querySelector('.t');if(g&&t&&t.getBoundingClientRect().top-g.getBoundingClientRect().bottom<16)r.push([i,'kata besar berhimpitan dengan teks']);
p.querySelectorAll('.big,h1,h2,td,li').forEach(e=>{if(e.scrollWidth>e.clientWidth+2)r.push([i,'kata terlalu lebar: '+e.textContent])})});
const o=document.createElement('pre');o.id='hasil-cek';o.textContent=JSON.stringify(r);document.body.append(o)})</script>"""


def gagal(m):
    sys.exit("GAGAL: " + m)


def b64(p):
    return base64.b64encode(p.read_bytes()).decode()


def inline(s):
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(s, quote=False))


def gambar(spec, dasar):
    bagian = [x.strip() for x in spec.split("|")]
    f = dasar / bagian[0]
    if not f.is_file():
        gagal(f"gambar tidak ditemukan: {f}. Buat gambarnya dulu, atau hapus barisnya dari naskah.")
    kepala = f.read_bytes()[:12]  # isi file menentukan jenisnya; ekstensi sering keliru
    if kepala[:3] == b"\xff\xd8\xff": tipe = "image/jpeg"
    elif kepala[:4] == b"\x89PNG": tipe = "image/png"
    elif kepala[8:12] == b"WEBP": tipe = "image/webp"
    else: gagal(f"{f} bukan JPEG, PNG, atau WebP")
    alt = html.escape(bagian[1] if len(bagian) > 1 else "")
    if not alt:
        print(f"PERINGATAN: {f.name} belum punya teks alternatif")
    pos = f' style="object-position:{html.escape(bagian[2])}"' if len(bagian) > 2 else ""
    return f'<img src="data:{tipe};base64,{b64(f)}" alt="{alt}"{pos}>'


def blok(teks):
    """Paragraf, daftar (- atau 1.), dan baris kecil (>)."""
    out = []
    for b in re.split(r"\n\s*\n", teks.strip()):
        item, jenis = [], None
        def tutup():
            if not item: return
            if jenis in ("ul", "ol"): out.append(f"<{jenis}>" + "".join(f"<li>{inline(x)}</li>" for x in item) + f"</{jenis}>")
            else: out.append(f'<p{" class=kecil" if jenis == "kecil" else ""}>{inline(" ".join(item))}</p>')
            item.clear()
        for l in filter(None, (x.strip() for x in b.splitlines())):
            m = re.match(r"(-|\d+\.|>)\s+(.*)", l)
            j = {"-": "ul", ">": "kecil"}.get(m[1], "ol") if m else "p"
            if j != jenis: tutup(); jenis = j
            item.append(m[2] if m else l)
        tutup()
    return "".join(out)


def tabel(teks):
    baris = [[c.strip() for c in l.strip().strip("|").split("|")] if not l.strip().startswith("||") else
             [""] + [c.strip() for c in l.strip().strip("|").split("|")]
             for l in teks.splitlines() if l.strip().startswith("|") and not re.fullmatch(r"[\s|:-]+", l)]
    if len(baris) < 2 or len({len(b) for b in baris}) != 1:
        gagal("tabel butuh baris judul dan isi dengan jumlah kolom yang sama")
    def sel(c):
        m = re.match(r"(ya|tidak)\b", c, re.I)
        return f'<td{f" class={m[1].lower()}" if m else ""}>{inline(c)}</td>'
    return "<table><tr>" + "".join(f"<th>{inline(c)}</th>" for c in baris[0]) + "</tr>" + "".join(
        f"<tr><th>{inline(b[0])}</th>" + "".join(map(sel, b[1:])) + "</tr>" for b in baris[1:]) + "</table>"


def rakit(path):
    src = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = re.match(r"\s*---\n(.*?)\n---\n(.*)", src, re.S)
    if not m: gagal("naskah harus diawali blok --- judul: ... ---")
    meta = {k.strip().lower(): v.strip() for k, v in (l.split(":", 1) for l in m[1].splitlines() if ":" in l)}
    judul = meta.get("judul") or gagal("judul belum diisi")
    sub = inline(meta.get("subjudul", ""))
    if meta.get("sampul"):
        hal = [f'<section class="p cover">{gambar(meta["sampul"], path.parent)}<div class="ct"><h1 style="--j:{max(5, min(7.4, 160 / len(judul))):.2f}cqw">{inline(judul)}</h1><p>{sub}</p></div></section>']
    else:
        hal = [f'<section class="p kuning polos"><h1>{inline(judul)}</h1><p>{sub}</p></section>']
    nama, no, dulu = ["sampul"], 0, None
    bagian = re.split(r"^# +", m[2], flags=re.M)
    if bagian[0].strip(): gagal("ada teks sebelum halaman pertama (# cerita ...)")
    for b in bagian[1:]:
        kepala, _, isi = b.partition("\n")
        k, _, arg = kepala.partition(":")
        kata, arg = k.lower().split(), arg.strip()
        if not kata or kata[0] not in JENIS: gagal(f'jenis halaman "{k}" tidak dikenal; pilih: {", ".join(JENIS)}')
        jenis, warna = kata[0], (kata[1] if len(kata) > 1 else "putih")
        if warna not in WARNA: gagal(f'warna "{warna}" tidak dikenal; pilih: {", ".join(WARNA)}')
        nama.append(f"{jenis} '{arg.split('|')[0].strip()}'")
        if jenis in ("cerita", "gambar"):
            no += 1; akhir = f'<div class="t">{blok(isi)}</div><span class="no">{no}</span></section>'
            if jenis == "cerita":
                if warna == dulu: print(f"PERINGATAN: halaman cerita {no} berwarna sama dengan sebelumnya ({warna})")
                hal.append(f'<section class="p {warna}"><p class="big">{inline(arg)}</p>{akhir}')
            else: hal.append(f'<section class="p gbr">{gambar(arg, path.parent)}{akhir}')
            dulu = warna if jenis == "cerita" else None
        else:
            kelas = {"tabel": "", "aktivitas": " main", "catatan": " ortu"}[jenis]
            hal.append(f'<section class="p {warna}{kelas}"><h2>{inline(arg)}</h2>{tabel(isi) if jenis == "tabel" else blok(isi)}</section>')
    huruf = "".join(f"@font-face{{font-family:{n};font-weight:{w};src:url(data:font/woff2;base64,{b64(FONTS / f)})}}" for n, w, f in
                    [("Andika", 400, "andika-latin-400-normal.woff2"), ("Andika", 700, "andika-latin-700-normal.woff2"), ("Baloo", 800, "baloo-2-latin-800-normal.woff2")])
    doc = (f'<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
           f'<title>{html.escape(judul)}</title><style>{huruf}{CSS}</style></head><body><main class="w">{"".join(hal)}</main></body></html>')
    return judul, doc, nama


def cari_chrome(p):
    kandidat = [p, os.environ.get("CHROME_PATH"), "/opt/pw-browsers/chromium", *map(shutil.which, ["chromium", "chromium-browser", "google-chrome", "chrome", "msedge"]),
                "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", r"C:\Program Files\Google\Chrome\Application\chrome.exe"]
    return next((k for k in kandidat if k and os.path.isfile(k) and os.access(k, os.X_OK)), None)


def main():
    a = argparse.ArgumentParser(); a.add_argument("naskah", type=pathlib.Path); a.add_argument("--out", type=pathlib.Path); a.add_argument("--chrome")
    a = a.parse_args()
    if not a.naskah.is_file(): gagal(f"naskah tidak ditemukan: {a.naskah}")
    judul, doc, nama = rakit(a.naskah.resolve())
    out = (a.out or a.naskah.parent).resolve(); out.mkdir(parents=True, exist_ok=True)
    slug = re.sub(r"[^a-z0-9]+", "-", judul.lower()).strip("-") or "buku"
    h, pdf, png = out / f"{slug}.html", out / f"{slug}.pdf", out / "pratinjau.png"
    h.write_text(doc, encoding="utf-8"); print(f"HTML      : {h} ({len(nama)} halaman)")
    chrome = cari_chrome(a.chrome)
    if not chrome: print("PERINGATAN: Chrome/Chromium tidak ditemukan; PDF, pemeriksaan, dan pratinjau dilewati."); sys.exit(2)
    with tempfile.TemporaryDirectory() as td:
        def jalan(*x):
            r = subprocess.run([chrome, "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--disable-background-networking", "--disable-component-update", f"--user-data-dir={td}/profil", "--virtual-time-budget=5000", *x], capture_output=True, text=True, encoding="utf-8", timeout=120)
            return r.stdout
        pdf.unlink(missing_ok=True); png.unlink(missing_ok=True)
        jalan("--no-pdf-header-footer", f"--print-to-pdf={pdf}", h.as_uri())
        if not pdf.exists(): gagal("Chrome tidak menghasilkan PDF")
        print(f"PDF       : {pdf}")
        tinggi = 24 + len(nama) * 802
        jalan(f"--window-size=1100,{tinggi}", f"--screenshot={png}", h.as_uri())
        print(f"Pratinjau : {png}" if png.exists() else "PERINGATAN: pratinjau gagal dibuat")
        uji = pathlib.Path(td) / "uji.html"; uji.write_text(doc.replace("</body>", CEK + "</body>"), encoding="utf-8")
        m = re.search(r'<pre id="hasil-cek">(.*?)</pre>', jalan("--window-size=1100,800", "--dump-dom", uji.as_uri()), re.S)
        if not m: gagal("pemeriksaan tata letak tidak berjalan; periksa pratinjau secara manual")
    masalah = json.loads(html.unescape(m[1]))
    for i, x in masalah: print(f"PERBAIKI  : halaman {i + 1} ({nama[i]}): {x}")
    print("Tata letak: " + (f"{len(masalah)} masalah" if masalah else "OK")); sys.exit(1 if masalah else 0)


if __name__ == "__main__":
    main()
