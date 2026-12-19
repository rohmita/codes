"""Siklus air beranimasi (kelas 5 SD). Mode C: Canvas svgkit + ilustrasi tulis tangan."""
import sys, math, random
sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parents[2] / "scripts"))
from svgkit import Canvas, PALETTE, text_width, INK, MUTED

random.seed(3)
T = 12.0                                   # timeline induk (detik)
STAGES = [0, 2.6, 5.2, 7.8, 10.4, 12.0]    # batas tahap 1-4 + ringkasan
pc = lambda t: f"{100 * t / T:.2f}%"

c = Canvas(1280, 720, title="Siklus air",
           desc="Animasi siklus air: (1) evaporasi—panas matahari menguapkan air laut; (2) kondensasi—uap air "
                "mendingin menjadi awan; (3) presipitasi—hujan turun di pegunungan; (4) aliran permukaan—air "
                "mengalir lewat sungai kembali ke laut, sebagian meresap ke tanah (infiltrasi).")
A = c.add

# ------------------------------------------------------------------ defs
c.add_def('''<linearGradient id="langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6EBFF"/><stop offset="1" stop-color="#F3F9FF"/></linearGradient>
<linearGradient id="laut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5DA3EA"/><stop offset="1" stop-color="#2A5BB8"/></linearGradient>
<linearGradient id="rumput" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CC36F"/><stop offset="1" stop-color="#5E9A4B"/></linearGradient>
<clipPath id="darat"><path d="M560,640 L604,486 C680,470 760,440 822,398 L1000,246 L1100,326 C1160,356 1220,366 1280,368 L1280,640 Z"/></clipPath>
<marker id="pUap" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 L2.6,5 z" fill="#3A72DB"/></marker>
<marker id="pAbu" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 L2.6,5 z" fill="#64748B"/></marker>
<marker id="pAir" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0,0 L10,5 L0,10 L2.6,5 z" fill="#1E4FA8"/></marker>''')

# ------------------------------------------------------------------ latar
A('<rect x="0" y="0" width="1280" height="640" fill="url(#langit)"/>', layer="back")
# matahari (berpendar saat tahap 1)
rays = "".join(f'<line x1="{120 + 66 * math.cos(a):.1f}" y1="{112 + 66 * math.sin(a):.1f}" '
               f'x2="{120 + 88 * math.cos(a):.1f}" y2="{112 + 88 * math.sin(a):.1f}"/>'
               for a in [k * math.pi / 6 for k in range(12)])
A(f'<g id="matahari"><circle id="pendar" cx="120" cy="112" r="64" fill="#F6C344" opacity="0.25"/>'
  f'<g stroke="#F0A92E" stroke-width="5" stroke-linecap="round">{rays}</g>'
  f'<circle cx="120" cy="112" r="50" fill="#F6C344" stroke="#F0A92E" stroke-width="3"/></g>', layer="back")
# laut dengan ombak
wave = " ".join(f"Q{x + 25},{472 + (6 if (x // 50) % 2 else -6)} {x + 50},472" for x in range(0, 600, 50))
A(f'<path d="M0,472 {wave} L640,640 L0,640 Z" fill="url(#laut)"/>', layer="back")
# daratan: rumput + lapisan tanah (dipotong bentuk daratan)
A('<path d="M560,640 L604,486 C680,470 760,440 822,398 L1000,246 L1100,326 C1160,356 1220,366 1280,368 L1280,640 Z" fill="url(#rumput)"/>'
  '<g clip-path="url(#darat)"><path d="M540,556 C700,540 860,470 1000,452 C1120,440 1200,468 1280,470 L1280,640 L540,640 Z" fill="#C9A26B"/>'
  '<path d="M540,556 C700,540 860,470 1000,452 C1120,440 1200,468 1280,470" fill="none" stroke="#A97F4A" stroke-width="2"/></g>', layer="back")
# puncak gunung lebih gelap
A('<path d="M822,398 L1000,246 L1100,326 C1040,330 980,352 900,390 Z" fill="#6E9E5C" opacity="0.55"/>', layer="back")
# pepohonan sederhana
for tx, ty in [(700, 468), (735, 455), (1160, 362), (1200, 366)]:
    A(f'<rect x="{tx - 3}" y="{ty - 6}" width="6" height="16" fill="#7A5230"/><circle cx="{tx}" cy="{ty - 16}" r="14" fill="#3F7F34"/>', layer="back")

# ------------------------------------------------------------------ sungai (aliran permukaan)
river = "M985,262 C960,300 930,318 900,352 C870,386 820,392 790,420 C760,448 700,458 660,474 C640,482 620,486 600,492"
A(f'<path d="{river}" fill="none" stroke="#5DA3EA" stroke-width="11" stroke-linecap="round"/>'
  f'<path class="arus" d="{river}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.85"/>', layer="edges")
A('<path d="M640,478 L596,494" fill="none" stroke="#1E4FA8" stroke-width="4" marker-end="url(#pAir)"/>', layer="edges")

# permukaan lereng gunung (dipakai panah resapan & hujan)
surface = lambda x: 398 - (x - 822) * (398 - 246) / (1000 - 822) if x < 1000 else 246 + (x - 1000) * 80 / 100
# infiltrasi: panah putus-putus ke dalam tanah
for x0 in (930, 1000, 1080):
    y0 = max(surface(x0) + 24, 400)
    A(f'<path class="resap" d="M{x0},{y0:.0f} L{x0},{575}" fill="none" stroke="#2A5BB8" stroke-width="3" '
      f'stroke-dasharray="7 6" marker-end="url(#pAir)"/>', layer="edges")

# ------------------------------------------------------------------ awan
def cloud(cx, cy, s, fill, stroke, cid, cls=""):
    blobs = [(-60, 10, 34), (-25, -12, 42), (20, -18, 46), (60, 4, 36), (0, 16, 40)]
    circles = "".join(f'<circle cx="{cx + dx * s:.1f}" cy="{cy + dy * s:.1f}" r="{r * s:.1f}"/>' for dx, dy, r in blobs)
    return (f'<g id="{cid}"{cls}><g fill="{stroke}" transform="translate(0 3)">{circles}</g>'
            f'<g fill="{fill}">{circles}</g></g>')
A(cloud(450, 190, 1.0, "#FFFFFF", "#CBD5E1", "awan1", ' class="tumbuh"'), layer="nodes")
A(cloud(930, 160, 1.15, "#E2E8F0", "#94A3B8", "awan2"), layer="nodes")

# angin membawa awan
A('<path d="M548,156 C640,118 760,116 830,138" fill="none" stroke="#64748B" stroke-width="3" '
  'stroke-dasharray="8 7" marker-end="url(#pAbu)"/>', layer="edges")
A(f'<text x="690" y="112" font-size="16" font-style="italic" fill="{MUTED}" text-anchor="middle">angin membawa awan</text>', layer="front")

# ------------------------------------------------------------------ evaporasi: jalur uap + partikel
vap_paths = []
for k, x in enumerate([300, 380, 460]):
    d = f"M{x},462 C{x - 22},410 {x + 22},360 {x},314 C{x - 16},286 {x + 8},262 {x},246"
    vap_paths.append(d)
    c.add_def(f'<path id="uap{k}" d="{d}"/>')
    A(f'<path d="{d}" fill="none" stroke="#3A72DB" stroke-width="2.5" stroke-dasharray="5 7" '
      f'opacity="0.55" marker-end="url(#pUap)"/>', layer="edges")
parts = []
for k in range(3):
    for j in range(3):
        parts.append(f'<circle r="5" fill="#FFFFFF" stroke="#93C5FD" stroke-width="2" opacity="0">'
                     f'<set attributeName="opacity" to="1" begin="0s"/>'
                     f'<animateMotion dur="3s" begin="{-(j * 1.0 + k * 0.35):.2f}s" repeatCount="indefinite">'
                     f'<mpath href="#uap{k}"/></animateMotion>'
                     f'<animate attributeName="fill-opacity" values="1;1;0" keyTimes="0;0.7;1" dur="3s" '
                     f'begin="{-(j * 1.0 + k * 0.35):.2f}s" repeatCount="indefinite"/>'
                     f'<animate attributeName="stroke-opacity" values="1;1;0" keyTimes="0;0.7;1" dur="3s" '
                     f'begin="{-(j * 1.0 + k * 0.35):.2f}s" repeatCount="indefinite"/></circle>')
A("".join(parts), layer="front")

# ------------------------------------------------------------------ presipitasi: garis hujan statis + tetes jatuh
rain_static, drops = [], []
for k, x in enumerate(range(860, 1031, 24)):
    ys = surface(x) - 8
    rain_static.append(f'<line x1="{x}" y1="212" x2="{x - 8}" y2="{ys:.0f}"/>')
    for j in range(2):
        b = -(random.random() * 0.9 + j * 0.45)
        drops.append(f'<path d="M0,-14 L-1.5,0" stroke="#2A5BB8" stroke-width="3.5" stroke-linecap="round" opacity="0">'
                     f'<set attributeName="opacity" to="1" begin="0s"/>'
                     f'<animateTransform attributeName="transform" type="translate" values="{x},214; {x - 8},{ys:.0f}" '
                     f'keyTimes="0;1" calcMode="spline" keySplines="0.55 0 1 1" dur="0.9s" begin="{b:.2f}s" '
                     f'repeatCount="indefinite"/></path>')
A('<g id="hujan" stroke="#93C5FD" stroke-width="2" stroke-dasharray="10 12" stroke-linecap="round">' + "".join(rain_static) + "</g>", layer="edges")
A("".join(drops), layer="front")

# ------------------------------------------------------------------ label tahap (selalu tampil) + sorotan
COLORS = ["coral", "blue", "purple", "teal"]
def tag(cx, cy, num, name, color, k):
    p = PALETTE[color]
    tw = text_width(name, 19, 700)
    w, h = tw + 64, 42
    x = cx - w / 2
    return (f'<g id="label{k}">'
            f'<rect class="sorot s{k}" x="{x - 5:.1f}" y="{cy - h / 2 - 5:.1f}" width="{w + 10:.1f}" height="{h + 10}" rx="{(h + 10) / 2}" '
            f'fill="none" stroke="{p["base"]}" stroke-width="4" opacity="0"/>'
            f'<rect x="{x:.1f}" y="{cy - h / 2}" width="{w:.1f}" height="{h}" rx="{h / 2}" fill="#FFFFFF" stroke="{p["base"]}" stroke-width="2.5"/>'
            f'<circle cx="{x + 22:.1f}" cy="{cy}" r="14" fill="{p["solid"]}"/>'
            f'<text x="{x + 22:.1f}" y="{cy + 6}" font-size="16" font-weight="800" fill="#FFFFFF" text-anchor="middle">{num}</text>'
            f'<text x="{x + 44:.1f}" y="{cy + 7}" font-size="19" font-weight="700" fill="{p["ink"]}">{name}</text></g>')
A(tag(170, 380, 1, "Evaporasi", "coral", 1), layer="front")
A(tag(440, 106, 2, "Kondensasi", "blue", 2), layer="front")
A(tag(1150, 200, 3, "Presipitasi", "purple", 3), layer="front")
A(tag(760, 512, 4, "Aliran permukaan", "teal", 4), layer="front")
A(f'<text x="1060" y="612" font-size="17" font-style="italic" fill="#5B3A16" text-anchor="middle">meresap ke tanah (infiltrasi)</text>', layer="front")

# judul
A(f'<text x="640" y="48" font-size="32" font-weight="800" fill="{INK}" text-anchor="middle">Siklus Air</text>', layer="front")

# ------------------------------------------------------------------ keterangan bawah (berganti per tahap)
A('<rect x="0" y="640" width="1280" height="80" fill="#FFFFFF"/><line x1="0" y1="640" x2="1280" y2="640" stroke="#E2E8F0" stroke-width="2"/>', layer="front")
caps = ["1. Evaporasi: panas matahari menguapkan air laut menjadi uap air yang naik ke udara.",
        "2. Kondensasi: uap air mendingin di udara, lalu mengembun menjadi titik air yang membentuk awan.",
        "3. Presipitasi: titik air di awan makin berat, lalu jatuh sebagai hujan.",
        "4. Aliran permukaan: air hujan mengalir lewat sungai kembali ke laut; sebagian meresap ke tanah."]
for k, s in enumerate(caps, 1):
    A(f'<text class="cap c{k}" opacity="0" x="640" y="687" font-size="20" fill="{INK}" text-anchor="middle">{s}</text>', layer="front")
A(f'<text class="cap ringkas" x="640" y="687" font-size="20" font-weight="600" fill="{INK}" text-anchor="middle">'
  'Air terus berputar: menguap, mengembun menjadi awan, turun sebagai hujan, lalu kembali ke laut.</text>', layer="front")

# ------------------------------------------------------------------ CSS: satu timeline induk T
css = [f".cap,.sorot{{animation-duration:{T}s;animation-iteration-count:infinite;animation-fill-mode:both}}"]
for k in range(1, 5):
    a, b = STAGES[k - 1], STAGES[k]
    css.append(f".c{k}{{animation-name:c{k}}}@keyframes c{k}{{0%,{pc(a)}{{opacity:0}}{pc(a + .3)},{pc(b - .3)}{{opacity:1}}{pc(b)},100%{{opacity:0}}}}")
    css.append(f".s{k}{{animation-name:s{k}}}@keyframes s{k}{{0%,{pc(a)}{{opacity:0}}{pc(a + .3)},{pc(b - .3)}{{opacity:1}}{pc(b)},100%{{opacity:0}}}}")
a = STAGES[4]
css.append(f".ringkas{{animation-name:rk}}@keyframes rk{{0%,{pc(a)}{{opacity:0}}{pc(a + .3)},{pc(T - .2)}{{opacity:1}}100%{{opacity:0}}}}")
# matahari berpendar di tahap 1, awan tumbuh di tahap 2
css.append(f"#pendar{{transform-box:fill-box;transform-origin:center;animation:pendar {T}s infinite both}}"
           f"@keyframes pendar{{0%,{pc(2.6)},100%{{transform:scale(1);opacity:.25}}{pc(1.3)}{{transform:scale(1.35);opacity:.5}}}}")
css.append(f".tumbuh{{transform-box:fill-box;transform-origin:center;animation:tumbuh {T}s infinite both}}"
           f"@keyframes tumbuh{{0%,{pc(2.6)}{{transform:scale(.9)}}{pc(4.6)},100%{{transform:scale(1)}}}}")
# arus sungai & resapan
css.append("@keyframes arus{from{stroke-dasharray:14 16;stroke-dashoffset:0}to{stroke-dasharray:14 16;stroke-dashoffset:-30}}"
           ".arus{animation:arus .9s linear infinite}"
           "@keyframes resap{from{stroke-dashoffset:0}to{stroke-dashoffset:-13}}.resap{animation:resap 1.2s linear infinite}")
c.add_css("\n".join(css))
c.save("siklus-air.svg")
print("saved")
