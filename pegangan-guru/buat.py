#!/usr/bin/env python3
"""PDF pegangan guru (soal, kunci, pembahasan) untuk tiap seri, dibaca dari index.html tiap seri.
Perlu: Chromium + Playwright (Node) dan pdftotext."""
import html, json, os, re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SERI = {1: "tka-sd", 2: "tka-sd-seri2", 3: "tka-sd-seri3", 4: "tka-sd-seri4", 5: "tka-sd-seri5"}
HURUF = "ABCDE"
CETAK = """const {chromium} = require('playwright');
(async () => {
  const [, , asal, tujuan, seri] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + asal, {waitUntil: 'load'});
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  const tepi = 'font-family:serif;font-size:8px;color:#666;width:100%;padding:0 15mm;';
  await p.pdf({path: tujuan, format: 'A4', printBackground: true, outline: true, tagged: true,
    displayHeaderFooter: true, margin: {top: '16mm', bottom: '16mm', left: '15mm', right: '15mm'},
    headerTemplate: `<div style="${tepi}text-align:right">Pegangan Guru · Latihan TKA SD Seri ${seri}</div>`,
    footerTemplate: `<div style="${tepi}text-align:center">Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></div>`});
  await b.close();
})();
"""
CSS = """
body{font:10.5pt/1.4 Cambria,Caladea,Georgia,serif;color:#111;margin:0}
h1{font-size:15pt;border-bottom:2px solid #1d4ed8;padding-bottom:3px;margin:0 0 10px;break-after:avoid}
h2{font-size:11.5pt;color:#1d4ed8;margin:14px 0 6px;break-after:avoid}
.baru{break-before:page}
.sampul{height:240mm;display:flex;flex-direction:column;justify-content:center;text-align:center}
.sampul h1{border:0;font-size:30pt}.sampul .seri{font-size:22pt;color:#1d4ed8;font-weight:bold}
.sampul table{margin:24px auto}.sampul .catatan{font-size:10pt;color:#444;margin:6px 30px}
table{border-collapse:collapse}td,th{border:1px solid #777;padding:2px 8px;text-align:left;vertical-align:top}th{background:#eef2ff}
.isi td{border:0;border-bottom:1px dotted #999;padding:5px 4px}.isi td+td{text-align:right;width:14mm}.isi{width:100%}
.ringkas{columns:5;column-gap:7mm;font-size:10pt}.ringkas div{break-inside:avoid;border-bottom:1px dotted #bbb}
.ringkas b{display:inline-block;width:9mm}
.soal{break-inside:avoid;margin:0 0 9px;padding-bottom:7px;border-bottom:1px solid #ddd}
.kepala{display:flex;justify-content:space-between;align-items:baseline}.no{font-weight:bold}.tag{font-size:8pt;color:#555}
.stem{margin:1px 0 4px}
ol{list-style:none;margin:0 0 4px;padding:0}ol.dua{display:grid;grid-template-columns:1fr 1fr;column-gap:8px}
li{padding:1px 6px;border:1px solid transparent}li.benar{background:#dcfce7;border-color:#16a34a;font-weight:bold;border-radius:3px}
.gbr{display:block;margin:4px 0;width:auto;height:auto;max-height:58mm}
img.eq{display:inline-block}
.bahas{background:#f3f4f6;padding:3px 8px;border-left:3px solid #1d4ed8}
.bacaan{break-inside:avoid;border:1px solid #999;border-radius:4px;padding:6px 12px;margin:10px 0;background:#fffdf5}
.bacaan h3{margin:2px 0 4px;font-size:11pt;break-after:avoid}.bacaan p{margin:0 0 5px}.untuk{font-size:8.5pt;color:#555}
"""


def muat(folder):
    teks = (ROOT.parent / folder / "index.html").read_text()
    return json.JSONDecoder().raw_decode(teks, teks.index("const DB=") + len("const DB="))[0]


def susun(seri, db, halaman):
    def teks(s):
        def rumus(m):
            e = db["eq"][m[1]]
            return (f'<img class="eq" src="{e["src"]}" alt="{html.escape(e["alt"])}" '
                    f'style="width:{e["w"]}em;height:{e["h"]}em;vertical-align:-{e["d"]}em">')
        return re.sub(r"⟦(e\d+)⟧", rumus, html.escape(s, quote=False)).replace("\n", "<br>")

    def panjang(s):
        return len(re.sub(r"⟦(e\d+)⟧", lambda m: db["eq"][m[1]]["alt"], s))

    def gambar(k):
        g = db["img"][k]
        return f'<img class="gbr" src="{g["src"]}" alt="{html.escape(g["alt"])}" style="max-width:min(100%,{round(g["w"] * .75)}px)">'

    def tabel(t):
        return "<table>" + "".join("<tr>" + "".join(f"<td>{teks(c)}</td>" for c in r) + "</tr>" for r in t) + "</table>"

    def kunci(s):
        if s["tipe"] == "pg":
            return HURUF[s["kunci"]]
        if s["tipe"] == "mc":
            return ", ".join(HURUF[i] for i in s["kunci"])
        return "-".join("B" if k else "S" for k in s["kunci"])

    def soal(n, s):
        b = [f'<div class="soal"><div class="kepala"><span class="no">Soal {n}</span>'
             f'<span class="tag">{html.escape(s["t"])} · {"HOTS (sulit)" if s["l"] == "H" else "LOTS (mudah)"}</span></div>',
             f'<div class="stem">{teks(s["q"])}</div>']
        if s.get("tabel"):
            b.append(tabel(s["tabel"]))
        if s.get("img"):
            b.append(gambar(s["img"]))
        if s["tipe"] == "bs":
            b.append('<table><tr><th>Pernyataan</th><th>Jawaban</th></tr>' + "".join(
                f'<tr><td>{teks(p)}</td><td><b>{"Benar" if k else "Salah"}</b></td></tr>' for p, k in zip(s["o"], s["kunci"])) + "</table>")
        else:
            benar = [s["kunci"]] if s["tipe"] == "pg" else s["kunci"]
            dua = " dua" if max(map(panjang, s["o"])) <= 34 else ""
            b.append(f'<ol class="{dua.strip()}">' + "".join(
                f'<li class="{"benar" if i in benar else ""}">{HURUF[i]}. {teks(o)}{" ✓" if i in benar else ""}</li>'
                for i, o in enumerate(s["o"])) + "</ol>")
        jenis = {"pg": "", "mc": " (lebih dari satu jawaban)", "bs": " (B = Benar, S = Salah)"}[s["tipe"]]
        b.append(f'<div class="bahas"><b>Kunci: {kunci(s)}</b>{jenis}<br>Pembahasan: {teks(s["b"])}</div></div>')
        return "".join(b)

    mapel = db["mapel"]
    for m in mapel:            # tanpa bacaan: kumpulkan per topik, soal tambahan ikut topiknya
        if not m["cfg"].get("bacaan"):
            topik_urut = list(dict.fromkeys(s["t"] for s in m["soal"]))
            m["soal"] = sorted(m["soal"], key=lambda s: topik_urut.index(s["t"]))
    baris = "".join(f'<tr><td>{m["cfg"]["mapel"]}</td><td>{len(m["soal"])} soal</td>'
                    f'<td>{sum(s["l"] == "L" for s in m["soal"])} mudah</td><td>{sum(s["l"] == "H" for s in m["soal"])} sulit</td></tr>' for m in mapel)
    judul_bagian = [f'{m["cfg"]["mapel"]}: {b}' for m in mapel for b in ("Kunci Jawaban Ringkas", "Soal dan Pembahasan")]
    out = [f'<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>Pegangan Guru Latihan TKA SD Seri {seri}</title><style>{CSS}</style><body>',
           f'<div class="sampul"><h1>Pegangan Guru</h1><div class="seri">Latihan TKA SD · Seri {seri}</div>'
           f'<p>Soal, Kunci Jawaban, dan Pembahasan</p><table>{baris}</table>'
           '<p class="catatan">Memuat kunci jawaban. Simpan untuk guru.</p>'
           '<p class="catatan">Soal disusun dengan bantuan AI dan belum ditelaah guru mata pelajaran. '
           'Periksa kembali sebelum dipakai untuk penilaian.</p></div>',
           '<div class="baru"><h1>Daftar Isi</h1><table class="isi">' + "".join(
               f'<tr><td>{j}</td><td>{halaman.get(j, "")}</td></tr>' for j in judul_bagian) +
           '</table><p>Nomor soal di buku ini dikelompokkan per topik atau bacaan. Saat berlatih di aplikasi, urutan soal dan pilihan jawaban dapat diacak, '
           'jadi cocokkan jawaban berdasarkan isinya, bukan hurufnya.</p>'
           '<p>Di aplikasi, pilihan Mudah memuat soal LOTS, Sulit memuat soal HOTS, dan Campuran memuat keduanya. '
           'Penggolongan ini dibuat oleh penyusun soal.</p></div>']
    for m in mapel:
        nama = m["cfg"]["mapel"]
        out.append(f'<h1 class="baru">{nama}: Kunci Jawaban Ringkas</h1><div class="ringkas">' + "".join(
            f'<div><b>{n}.</b>{kunci(s)}</div>' for n, s in enumerate(m["soal"], 1)) + "</div>")
        out.append(f'<h1 class="baru">{nama}: Soal dan Pembahasan</h1>')
        topik = bacaan = None
        for n, s in enumerate(m["soal"], 1):
            judul = "Kebahasaan dan soal lepas" if m["cfg"].get("bacaan") and not s.get("bc") else s["t"]
            if s.get("bc") and s["bc"] != bacaan:
                bacaan = s["bc"]
                t = m["bacaan"][bacaan]
                akhir = n + sum(x.get("bc") == bacaan for x in m["soal"]) - 1
                out.append(f'<div class="bacaan"><div class="untuk">{html.escape(s["t"])} · untuk soal {n}–{akhir}</div>'
                           f'<h3>{html.escape(t["judul"])}</h3>' + "".join(f"<p>{teks(p)}</p>" for p in t["isi"].split("\n\n")) +
                           (tabel(t["tabel"]) if t.get("tabel") else "") + (gambar(t["img"]) if t.get("img") else "") + "</div>")
            elif not s.get("bc") and judul != topik:
                topik = judul
                out.append(f"<h2>{html.escape(judul)}</h2>")
            out.append(soal(n, s))
    out.append("</body></html>")
    return "".join(out), judul_bagian


def main():
    node_path = subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()
    env = {**os.environ, "NODE_PATH": os.environ.get("NODE_PATH") or node_path}
    with tempfile.TemporaryDirectory() as tmp:
        cetak = Path(tmp, "cetak.js")
        cetak.write_text(CETAK)
        for seri, folder in SERI.items():
            db, halaman = muat(folder), {}
            keluar = ROOT / f"pegangan-guru-seri-{seri}.pdf"
            for putaran in range(2):   # putaran kedua mengisi nomor halaman daftar isi
                isi, judul = susun(seri, db, halaman)
                sumber = Path(tmp, f"seri{seri}.html")
                sumber.write_text(isi)
                subprocess.run(["node", str(cetak), str(sumber), str(keluar), str(seri)], check=True, env=env)
                lembar = subprocess.run(["pdftotext", "-layout", str(keluar), "-"], capture_output=True, text=True, check=True).stdout.split("\f")
                baru = {j: next(i for i, t in enumerate(lembar, 1) if i > 2 and j in " ".join(t.split())) for j in judul}
                if putaran and baru != halaman:
                    sys.exit(f"seri {seri}: nomor halaman daftar isi bergeser")
                halaman = baru
            jumlah = sum(len(m["soal"]) for m in db["mapel"])
            n_bahas = "".join(lembar).count("Pembahasan:")
            assert n_bahas == jumlah, f"seri {seri}: {n_bahas} pembahasan untuk {jumlah} soal"
            print(f"{keluar.name}: {jumlah} soal, {len(lembar) - 1} halaman, {keluar.stat().st_size / 1e6:.1f} MB")


main()
