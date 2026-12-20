#!/usr/bin/env python3
"""Ubah SVG ikon menjadi tag favicon data-URI yang siap ditempel di <head>.

Pakai:
  python favicon.py ikon.svg            # cetak <link rel="icon" ...>
  python favicon.py ikon.svg --png out  # juga render PNG 64 & 256 (butuh playwright) untuk dicek mata

Aturan yang dicek (lihat references/ikon-favicon.md):
  - viewBox 0 0 64 64, ada latar <rect ... rx=...> (ikon terbaca di tab gelap/terang)
  - tanpa tanda kutip ganda di dalam SVG (pakai kutip tunggal) supaya aman di atribut href
  - ukuran hasil < 2 KB
"""
import sys, re, urllib.parse, pathlib, subprocess

def encode(svg: str) -> str:
    svg = re.sub(r"\s+", " ", svg.strip()).replace('"', "'")
    # encode hanya karakter yang wajib, biarkan sisanya terbaca
    return urllib.parse.quote(svg, safe=" /:=,.-'()+;!*@$")

def check(svg: str):
    warn = []
    if "viewBox='0 0 64 64'" not in svg.replace('"', "'"):
        warn.append("viewBox sebaiknya 0 0 64 64")
    if "<rect" not in svg:
        warn.append("tambahkan latar <rect width='64' height='64' rx='14' fill='#0b1730'/>")
    if "<text" in svg:
        warn.append("teks di favicon hanya boleh 1–2 huruf besar (mis. 'pH'); selain itu pakai bentuk")
    return warn

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
    for w in check(src):
        print("PERINGATAN:", w, file=sys.stderr)
    data = encode(src)
    tag = f'<link rel="icon" href="data:image/svg+xml,{data}">'
    if len(tag) > 2048:
        print(f"PERINGATAN: favicon {len(tag)} byte, sederhanakan bentuknya", file=sys.stderr)
    print(tag)
    if "--png" in sys.argv:
        out = pathlib.Path(sys.argv[sys.argv.index("--png") + 1]); out.mkdir(parents=True, exist_ok=True)
        html = out / "_fav.html"
        html.write_text(f"<body style='margin:0;background:#888'><img src=\"data:image/svg+xml,{data}\" width=256><img src=\"data:image/svg+xml,{data}\" width=64><img src=\"data:image/svg+xml,{data}\" width=16></body>")
        js = f"const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:360,height:260}}}});await p.goto('file://{html.resolve()}');await p.screenshot({{path:'{(out/'favicon-preview.png').resolve()}'}});await b.close()}})()"
        subprocess.run(["node", "-e", js], check=False)
        print("Pratinjau:", out / "favicon-preview.png", file=sys.stderr)

if __name__ == "__main__":
    main()
