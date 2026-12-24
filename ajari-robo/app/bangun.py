"""Rakit ../ajari-robo.html: satu file mandiri. python3 bangun.py
Rubrik diambil dari ../uji-jev supaya sama persis dengan yang diuji."""
import base64, json, re, sys, urllib.request
from pathlib import Path
D = Path(__file__).parent; sys.path.insert(0, str(D.parent / "uji-jev")); sys.dont_write_bytecode = True
import rubrik, rubrik_bias
def rub(p, versi, gagasan, ya=None):
    r = {"versi": versi, "depan": p["state"][:-1], "gagasan": gagasan, "pertanyaan": p["questions"]}
    return dict(r, ya=ya) if ya else r
R = {"bias": rub(rubrik_bias.permintaan("", "D"), "v3", ["sebab", "ragam", "tindakan"], rubrik_bias.YA),
     "halusinasi": rub(rubrik.permintaan("halusinasi", "", "v2"), "v2", ["pola", "wajar_salah", "periksa"])}
F = D / "huruf.css"
if not F.exists():
    ua = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"}; ambil = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=ua)).read()
    css = ambil("https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Gabarito:wght@700;800&display=swap").decode()
    blok = [b for n, b in re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S) if n == "latin"]
    assert len(blok) == 4, "huruf tidak lengkap"
    F.write_text("\n".join(re.sub(r"url\((https:[^)]+)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode(ambil(m[1])).decode() + ")", b) for b in blok))
js = (D / "aplikasi.js").read_text().replace("/*RUBRIK*/null", json.dumps(R, ensure_ascii=False)).replace("/*GAMBAR*/", (D / "gambar.js").read_text())
assert "</script" not in js
html = f'''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ajari Robo</title>
<style>
{F.read_text()}
{(D / "gaya.css").read_text()}</style>
</head>
<body>
<div id="app"></div>
<div id="suara" class="sembunyi" aria-live="polite"></div>
<noscript>Aplikasi ini memerlukan JavaScript.</noscript>
<script>
{js}</script>
</body>
</html>
'''
(D.parent / "ajari-robo.html").write_text(html); print("ajari-robo.html", len(html) // 1024, "KB")
