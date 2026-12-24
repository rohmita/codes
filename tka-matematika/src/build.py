#!/usr/bin/env python3
"""Cek kunci, render gambar & rumus, lalu rakit ../index.html (satu file mandiri).

Butuh skill geogebra-img dan latex-img (cari otomatis di ~/.claude/plugins, atau set
SKILLS_ROOT), pdflatex + pdftocairo, numpy/matplotlib/Pillow, serta Node + playwright.
"""
import base64, glob, hashlib, json, os, random, re, subprocess, sys, tempfile
from fractions import Fraction as F
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
sys.path.insert(0, str(SRC))


def skill(name):
    base = os.environ.get("SKILLS_ROOT", os.path.expanduser("~/.claude/plugins"))
    hit = glob.glob(f"{base}/**/{name}/skills/{name}/scripts", recursive=True)
    if not hit:
        sys.exit(f"skill {name} tidak ditemukan di {base}; set SKILLS_ROOT")
    sys.path.insert(0, sorted(hit)[-1])


skill("geogebra-img")
skill("latex-img")
from ggbimg import render as ggb_render  # noqa: E402
from latex_img import run as latex_run  # noqa: E402


# ---------------------------------------------------------------- verifikasi kunci
def nilai(teks):
    """Nilai numerik sebuah opsi (format Indonesia / pecahan LaTeX), atau None."""
    m = re.fullmatch(r"\$(\d*)\\frac\{(\d+)\}\{(\d+)\}\$", teks)
    if m:
        return int(m[1] or 0) + F(int(m[2]), int(m[3]))
    t = teks.replace("Rp", "")
    m = re.search(r"[−-]?(?:\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+\.\d{1,2}(?!\d)|\d+(?:,\d+)?)", t)
    if not m:
        return None
    s = m[0].replace("−", "-")
    if re.fullmatch(r"-?\d{1,3}(?:\.\d{3})+(?:,\d+)?", s):
        s = s.replace(".", "")
    return F(s.replace(",", "."))


def periksa(q, tag):
    teks = [q["soal"], q["bahas"], *q.get("opsi", []), *q.get("benar", []), *q.get("salah", []),
            *[p for p, _ in q.get("pernyataan", [])]]
    for s in teks:
        assert not re.search(r"[\x00-\x09\x0b-\x1f]", s), f"{tag}: karakter kontrol (lupa r-string?) di {s!r}"
        assert s.count("$") % 2 == 0, f"{tag}: tanda $ ganjil di {s!r}"
    hit = q["hit"]
    if q["tipe"] == "pg":
        o = q["opsi"]
        assert len(o) == 4 and len(set(o)) == 4, f"{tag}: opsi harus 4 dan berbeda"
        if isinstance(hit, str):
            assert o[0] == hit, f"{tag}: kunci {o[0]!r} != hitungan {hit!r}"
        elif hit is not None:
            h = F(str(round(float(hit), 6))) if isinstance(hit, float) else F(hit)
            assert nilai(o[0]) == h, f"{tag}: kunci {o[0]!r} != hitungan {hit}"
            unit = lambda s: re.sub(r"[\d.,−\-$ ]|Rp|\\frac|[{}]", "", s)
            for d in o[1:]:
                assert not (nilai(d) == h and unit(d) == unit(o[0])), f"{tag}: pengecoh {d!r} juga benar"
    elif q["tipe"] == "mc":
        b, s = q["benar"], q["salah"]
        assert b and s and len(set(b + s)) == len(b + s), f"{tag}: opsi MCMA bermasalah"
        if hit is not None:
            assert list(hit) == [True] * len(b) + [False] * len(s), f"{tag}: hitungan MCMA {hit}"
    else:
        kunci = [k for _, k in q["pernyataan"]]
        if hit is not None:
            assert list(hit) == kunci, f"{tag}: hitungan benar/salah {hit} != {kunci}"


# ---------------------------------------------------------------- render
EQ, IMG, _eq_idx, _img_idx = {}, {}, {}, {}
TMP = Path(tempfile.mkdtemp(prefix="tka-"))


def uri(path):
    return "data:image/png;base64," + base64.b64encode(Path(path).read_bytes()).decode()


def alt_rumus(t):
    t = re.sub(r"(\d+)\\frac\{([^{}]*)\}\{([^{}]*)\}", r"\1 \2/\3", t)
    t = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"\1/\2", t)
    t = t.replace(r"\sqrt[3]", "∛").replace(r"\sqrt", "√").replace(r"\times", " × ").replace(r"\approx", " ≈ ")
    return re.sub(r"[{}]", "", t.replace("\\%", "%"))


def rumus(tex):
    if tex not in _eq_idx:
        key = f"e{len(_eq_idx)}"
        out = TMP / f"{key}.png"
        r = latex_run({"tex": tex, "mode": "math", "display": "1", "size": "48", "pad": "2", "format": "png"}, str(out))
        assert not r["errors"], (tex, r["errors"])
        em = r["em_px"]
        w, h = r["size"]
        EQ[key] = {"src": uri(out), "w": round(w / em, 3), "h": round(h / em, 3),
                   "d": round(r["depth"] / em, 3), "alt": alt_rumus(tex)}
        _eq_idx[tex] = key
    return _eq_idx[tex]


def token(s):
    return re.sub(r"\$([^$]+)\$", lambda m: f"⟦{rumus(m[1])}⟧", s)


def gambar(spec, svg_jobs):
    ident = json.dumps(spec, sort_keys=True)
    if ident not in _img_idx:
        key = f"g{len(_img_idx)}"
        out = TMP / f"{key}.png"
        if spec["jenis"] == "ggb":
            r = ggb_render(dict(spec["params"]), str(out))
            assert not r["errors"], (spec["params"]["cmd"], r["errors"])
        else:
            svg_jobs.append({"svg": spec["svg"], "w": spec["w"], "h": spec["h"], "out": str(out)})
        IMG[key] = {"file": str(out), "w": spec["w"], "h": spec["h"], "alt": spec["alt"]}
        _img_idx[ident] = key
    return _img_idx[ident]


NODE_RENDER = """
const {chromium} = require('playwright'); const jobs = require(process.argv[1]);
(async () => { const b = await chromium.launch(); const p = await b.newPage({deviceScaleFactor: 2});
  for (const j of jobs) { await p.setViewportSize({width: Math.ceil(j.w), height: Math.ceil(j.h)});
    await p.setContent('<body style="margin:0">' + j.svg);
    await p.screenshot({path: j.out, clip: {x: 0, y: 0, width: j.w, height: j.h}}); }
  await b.close(); })().catch(e => { console.error(e); process.exit(1); });
"""


def susun_soal(daftar, bacaan, svg_jobs):
    """daftar = [(id, kelas, soal)] -> (soal siap pakai, teks bacaan)."""
    hasil, teks_baca = [], {}
    for b in bacaan:
        o = {"judul": b["judul"], "isi": b["isi"]}
        if b.get("tabel"):
            o["tabel"] = b["tabel"]
        if b.get("img"):
            o["img"] = gambar(b["img"], svg_jobs)
        teks_baca[b["id"]] = o
    for tag, kelas, q in daftar:
        periksa(q, tag)
        rnd = random.Random(tag)
        o = {"id": tag, "k": kelas, "t": q["topik"], "l": q["level"], "tipe": q["tipe"],
             "q": token(q["soal"]), "b": token(q["bahas"])}
        if q["tipe"] == "pg":
            opsi = q["opsi"]
            angka = all(re.fullmatch(r"(Rp)?[−-]?[\d.,]+ ?[^\d]*|\$\d*\\frac\{\d+\}\{\d+\}\$", x) for x in opsi)
            urut = sorted(range(4), key=lambda i: nilai(opsi[i])) if angka else rnd.sample(range(4), 4)
            o["o"] = [token(opsi[i]) for i in urut]
            o["kunci"] = urut.index(0)
            o["acak"] = not angka
        elif q["tipe"] == "mc":
            semua = q["benar"] + q["salah"]
            urut = rnd.sample(range(len(semua)), len(semua))
            o["o"] = [token(semua[i]) for i in urut]
            o["kunci"] = sorted(urut.index(i) for i in range(len(q["benar"])))
            o["acak"] = True
        else:
            o["o"] = [token(p) for p, _ in q["pernyataan"]]
            o["kunci"] = [k for _, k in q["pernyataan"]]
            o["acak"] = False
        if q.get("bacaan"):
            assert q["bacaan"] in teks_baca, f"{tag}: bacaan tidak ada"
            o["bc"] = q["bacaan"]
        if q["tabel"]:
            o["tabel"] = [[token(c) for c in row] for row in q["tabel"]]
        if q["img"]:
            o["img"] = gambar(q["img"], svg_jobs)
        hasil.append(o)
    return hasil, teks_baca


def jaga_id(daftar_mapel, catatan):
    """Riwayat dan tanda di localStorage menempel pada ID soal. Tolak build bila sebuah soal
    berpindah ID (akibat sisip, hapus, atau urut ulang). Mengubah isi soal di tempatnya boleh."""
    lama = json.loads(catatan.read_text()) if catatan.exists() else {}
    baru = {tag: hashlib.sha1(json.dumps(q, sort_keys=True, default=str).encode()).hexdigest()[:12]
            for _, daftar, _ in daftar_mapel for tag, _, q in daftar}
    di = {h: tag for tag, h in baru.items()}
    pindah = [f"{tag} -> {di[h]}" for tag, h in lama.items() if h in di and baru.get(tag) != h]
    if pindah:
        sys.exit(f"{len(pindah)} soal berpindah ID, contoh: {', '.join(pindah[:3])}. Taruh soal baru di akhir daftar.")
    catatan.write_text(json.dumps({**lama, **baru}, indent=0, sort_keys=True) + "\n")


def rakit_banyak(daftar_mapel, halaman, keluar):
    """daftar_mapel = [(cfg, daftar, bacaan)]; halaman = judul, merek, dan logo aplikasi."""
    svg_jobs, mapel = [], []
    for cfg, daftar, bacaan in daftar_mapel:
        hasil, teks_baca = susun_soal(daftar, bacaan, svg_jobs)
        mapel.append({"cfg": cfg, "soal": hasil, "bacaan": teks_baca})
    ids = [q["id"] for m in mapel for q in m["soal"]]
    assert len(ids) == len(set(ids)), "id soal bentrok antar mata pelajaran"

    jobs = TMP / "svg.json"
    jobs.write_text(json.dumps(svg_jobs))
    subprocess.run(["node", "-e", NODE_RENDER, str(jobs)], check=True)
    for v in IMG.values():
        v["src"] = uri(v.pop("file"))

    data = json.dumps({"kunci": halaman.get("kunci"), "seri": halaman.get("seri"), "mapel": mapel, "eq": EQ, "img": IMG}, ensure_ascii=False, separators=(",", ":"))
    html = (SRC / "template.html").read_text()
    for mark, isi in (("/*STYLE*/", (SRC / "style.css").read_text()),
                      ("/*DATA*/", "const DB=" + data.replace("</", "<\\/") + ";"),
                      ("/*APP*/", (SRC / "app.js").read_text())):
        assert html.count(mark) == 1
        html = html.replace(mark, isi)
    for mark, isi in (("{{JUDUL}}", halaman["judul"]), ("{{MEREK}}", halaman["merek"]), ("{{LOGO}}", halaman["logo"])):
        html = html.replace(mark, isi, 1)
    keluar.write_text(html)
    for m in mapel:
        hots = sum(q["l"] == "H" for q in m["soal"])
        print(f"{m['cfg']['mapel']}: soal={len(m['soal'])} HOTS={hots} LOTS={len(m['soal'])-hots}")
    print(f"gambar={len(IMG)} rumus={len(EQ)} ukuran={keluar.stat().st_size/1e6:.2f} MB")


def rakit(daftar, cfg, keluar, bacaan=()):
    """Aplikasi dengan satu mata pelajaran."""
    rakit_banyak([(cfg, daftar, bacaan)], cfg, keluar)


CFG_MTK = {"mapel": "Matematika", "kunci": "tka-mtk-sd.v1", "kelas": True, "berkas": "tka",
           "judul": "Latihan TKA Matematika SD Kelas 4–6", "merek": "Latihan TKA <b>Matematika SD</b>",
           "logo": "∑", "sapaan": "Siap berlatih Ujian TKA? 🎯"}


def mapel():
    import bank4, bank5, bank6
    daftar = [(f"{k}-{n:03d}", k, q) for k, mod in ((4, bank4), (5, bank5), (6, bank6))
              for n, q in enumerate(mod.SOAL, 1)]
    return CFG_MTK, daftar, ()


def main():
    cfg, daftar, _ = mapel()
    rakit(daftar, cfg, ROOT / "index.html")


if __name__ == "__main__":
    main()
