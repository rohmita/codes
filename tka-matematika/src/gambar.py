"""Pembuat gambar soal: SVG tulis tangan (gaya buku teks, mengikuti skill svg-maker)
dan spesifikasi GeoGebra (dirender oleh skill geogebra-img)."""
import math

FONT = "Cambria, Caladea, Georgia, 'Times New Roman', serif"
INK = "#1f2937"
BIRU, BIRU_M = "#dbeafe", "#3b82f6"
HIJAU, HIJAU_M = "#dcfce7", "#16a34a"
JINGGA, JINGGA_M = "#ffedd5", "#ea580c"
UNGU, UNGU_M = "#ede9fe", "#7c3aed"
ABU = "#9ca3af"
ISI = [BIRU, JINGGA, HIJAU, UNGU, "#fef9c3", "#fce7f3"]


def _svg(w, h, body, alt):
    s = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
         f'font-family="{FONT}" font-size="16" fill="{INK}">'
         f'<rect width="{w}" height="{h}" fill="#ffffff"/>{body}</svg>')
    return {"jenis": "svg", "svg": s, "w": w, "h": h, "alt": alt}


def _t(x, y, s, anchor="middle", size=16, weight=400, fill=INK, extra=""):
    s = str(s).replace("&", "&amp;").replace("<", "&lt;")
    return (f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-size="{size}" '
            f'font-weight="{weight}" fill="{fill}" {extra}>{s}</text>')


def _l(x1, y1, x2, y2, stroke=INK, sw=1.6, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d}/>'


def _r(x, y, w, h, fill="none", stroke=INK, sw=1.6):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def _p(pts, fill="none", stroke=INK, sw=1.6, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    p = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"{d}/>'


def _c(x, y, r, fill="none", stroke=INK, sw=1.6):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def _fmt(v):
    if float(v).is_integer():
        return f"{int(v):,}".replace(",", ".")
    return str(v).replace(".", ",")


# ---------------------------------------------------------------- data
def _sumbu(labels, ymax, step, ylab, w, h, x0=66, y0=None):
    y0 = y0 or h - 44
    top = 34
    body = ""
    n = int(round(ymax / step))
    for i in range(n + 1):
        y = y0 - (y0 - top) * i / n
        body += _l(x0, y, w - 14, y, "#d1d5db", 1)
        body += _t(x0 - 8, y + 5, _fmt(i * step), "end", 14)
    body += _l(x0, y0, x0, top - 8) + _l(x0, y0, w - 14, y0)
    body += _t(8, 20, ylab, "start", 14, 700)
    slot = (w - 14 - x0) / len(labels)
    xs = [x0 + slot * (i + .5) for i in range(len(labels))]
    for x, lab in zip(xs, labels):
        body += _t(x, y0 + 22, lab, size=14)
    return body, xs, lambda v: y0 - (y0 - top) * v / ymax, slot, y0


def batang(labels, values, ymax, step, ylab, w=500, h=300):
    body, xs, fy, slot, y0 = _sumbu(labels, ymax, step, ylab, w, h)
    for x, v in zip(xs, values):
        if v is None:
            body += _t(x, y0 - 16, "?", size=26, weight=700)
            continue
        body += _r(x - slot * .28, fy(v), slot * .56, y0 - fy(v), BIRU, BIRU_M)
    alt = "Diagram batang. " + ylab + ": " + ", ".join(
        f"{a} {'?' if b is None else _fmt(b)}" for a, b in zip(labels, values))
    return _svg(w, h, body, alt)


def garis(labels, values, ymax, step, ylab, w=500, h=300):
    body, xs, fy, slot, y0 = _sumbu(labels, ymax, step, ylab, w, h)
    pts = " ".join(f"{x:.1f},{fy(v):.1f}" for x, v in zip(xs, values))
    body += f'<polyline points="{pts}" fill="none" stroke="{BIRU_M}" stroke-width="2.5"/>'
    for x, v in zip(xs, values):
        body += _c(x, fy(v), 4.5, BIRU_M, BIRU_M)
    alt = "Diagram garis. " + ylab + ": " + ", ".join(f"{a} {_fmt(b)}" for a, b in zip(labels, values))
    return _svg(w, h, body, alt)


def piktogram(rows, ket, w=500):
    """rows = [(label, jumlah_simbol)], simbol boleh setengah (.5)."""
    rh = 40
    h = rh * len(rows) + 56
    body = ""
    for i, (lab, n) in enumerate(rows):
        y = 8 + i * rh
        body += _r(8, y, w - 16, rh) + _l(120, y, 120, y + rh)
        body += _t(18, y + 26, lab, "start")
        if n is None:
            body += _t(146, y + 28, "?", size=22, weight=700)
            continue
        for k in range(int(n)):
            body += _c(146 + k * 34, y + 20, 13, JINGGA, JINGGA_M, 2)
        if n % 1:
            cx = 146 + int(n) * 34
            body += (f'<path d="M{cx},{y+7} A13,13 0 0 0 {cx},{y+33} Z" fill="{JINGGA}" '
                     f'stroke="{JINGGA_M}" stroke-width="2"/>')
    y = 8 + len(rows) * rh + 28
    body += _c(22, y - 5, 11, JINGGA, JINGGA_M, 2) + _t(40, y, "= " + ket, "start")
    alt = "Piktogram. " + ", ".join(f"{a}: {'?' if b is None else _fmt(b)} simbol" for a, b in rows) + f". Satu simbol = {ket}."
    return _svg(w, h, body, alt)


def lingkaran_data(parts, w=440, h=280):
    """parts = [(label, persen, teks_tampil)]."""
    cx, cy, r = 140, 140, 122
    a = -90.0
    body, alt = "", []
    for i, (lab, pct, show) in enumerate(parts):
        b = a + pct * 3.6
        x1, y1 = cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))
        x2, y2 = cx + r * math.cos(math.radians(b)), cy + r * math.sin(math.radians(b))
        big = 1 if b - a > 180 else 0
        body += (f'<path d="M{cx},{cy} L{x1:.1f},{y1:.1f} A{r},{r} 0 {big} 1 {x2:.1f},{y2:.1f} Z" '
                 f'fill="{ISI[i % 6]}" stroke="{INK}" stroke-width="1.6"/>')
        m = math.radians((a + b) / 2)
        body += _t(cx + r * .64 * math.cos(m), cy + r * .64 * math.sin(m) + 5, show, weight=700)
        y = 60 + i * 30
        body += _r(290, y - 14, 18, 18, ISI[i % 6]) + _t(316, y, lab, "start")
        alt.append(f"{lab} {show}")
        a = b
    return _svg(w, h, body, "Diagram lingkaran: " + ", ".join(alt))


def putaran(warna, w=260, h=270):
    """Roda putar dengan juring sama besar; warna = daftar nama warna."""
    peta = {"Merah": "#fca5a5", "Biru": "#93c5fd", "Kuning": "#fde68a", "Hijau": "#86efac"}
    cx, cy, r = 130, 140, 118
    n = len(warna)
    body = ""
    for i, nm in enumerate(warna):
        a, b = math.radians(-90 + i * 360 / n), math.radians(-90 + (i + 1) * 360 / n)
        body += (f'<path d="M{cx},{cy} L{cx+r*math.cos(a):.1f},{cy+r*math.sin(a):.1f} A{r},{r} 0 0 1 '
                 f'{cx+r*math.cos(b):.1f},{cy+r*math.sin(b):.1f} Z" fill="{peta[nm]}" stroke="{INK}" stroke-width="1.6"/>')
        m = (a + b) / 2
        body += _t(cx + r * .68 * math.cos(m), cy + r * .68 * math.sin(m) + 5, nm, size=14, weight=700)
    body += _p([(cx - 10, 8), (cx + 10, 8), (cx, 34)], INK) + _c(cx, cy, 7, INK)
    return _svg(w, h, body, "Roda putar dengan juring sama besar: " + ", ".join(warna))


# ---------------------------------------------------------------- pecahan & bilangan
def pecahan_lingkaran(items, w=None):
    """items = [(bagian, diarsir, nama)]."""
    w = w or 170 * len(items)
    body, alt = "", []
    for k, (n, s, nama) in enumerate(items):
        cx, cy, r = 85 + 170 * k, 80, 68
        for i in range(n):
            a, b = math.radians(-90 + i * 360 / n), math.radians(-90 + (i + 1) * 360 / n)
            body += (f'<path d="M{cx},{cy} L{cx+r*math.cos(a):.1f},{cy+r*math.sin(a):.1f} A{r},{r} 0 0 1 '
                     f'{cx+r*math.cos(b):.1f},{cy+r*math.sin(b):.1f} Z" fill="{BIRU_M if i < s else "#fff"}" '
                     f'stroke="{INK}" stroke-width="1.6"/>')
        body += _t(cx, 174, nama, weight=700)
        alt.append(f"{nama}: {s} dari {n} bagian diarsir")
    return _svg(w, 186, body, "; ".join(alt))


def petak(cols, rows, arsir, s=36, ket=None):
    """Kertas berpetak; arsir = set (kolom,baris)."""
    body = ""
    for i in range(cols):
        for j in range(rows):
            body += _r(10 + i * s, 10 + j * s, s, s, BIRU_M if (i, j) in arsir else "#fff", "#6b7280", 1.2)
    h = rows * s + 20
    if ket:
        h += 26
        body += _t(10 + cols * s / 2, h - 8, ket)
    return _svg(cols * s + 20, h, body, f"Kertas berpetak {cols} kali {rows} dengan {len(arsir)} petak diarsir")


def garis_bilangan(a, b, step, huruf, label_tiap=1, w=560):
    n = int(round((b - a) / step))
    x = lambda v: 30 + (w - 60) * (v - a) / (b - a)
    body = _l(12, 56, w - 12, 56)
    body += _p([(8, 56), (18, 51), (18, 61)], INK) + _p([(w - 8, 56), (w - 18, 51), (w - 18, 61)], INK)
    for i in range(n + 1):
        v = a + i * step
        body += _l(x(v), 48, x(v), 64)
        if i % label_tiap == 0:
            body += _t(x(v), 86, _fmt(round(v, 3)))
    for nama, v in huruf.items():
        body += _c(x(v), 56, 5.5, JINGGA_M, JINGGA_M) + _t(x(v), 34, nama, weight=700, size=18)
    return _svg(w, 100, body, f"Garis bilangan dari {_fmt(a)} sampai {_fmt(b)} dengan titik " + ", ".join(huruf))


def jam(items):
    """items = [(jam, menit, keterangan)]."""
    body, alt = "", []
    for k, (hh, mm, ket) in enumerate(items):
        cx, cy, r = 95 + 200 * k, 92, 80
        body += _c(cx, cy, r, "#fff", INK, 3)
        for i in range(60):
            a = math.radians(i * 6 - 90)
            r1 = r - (10 if i % 5 == 0 else 5)
            body += _l(cx + r1 * math.cos(a), cy + r1 * math.sin(a), cx + (r - 2) * math.cos(a), cy + (r - 2) * math.sin(a), sw=2 if i % 5 == 0 else 1)
        for i in range(1, 13):
            a = math.radians(i * 30 - 90)
            body += _t(cx + (r - 23) * math.cos(a), cy + (r - 23) * math.sin(a) + 5, i, size=15, weight=700)
        ah = math.radians((hh % 12) * 30 + mm * .5 - 90)
        am = math.radians(mm * 6 - 90)
        body += _l(cx, cy, cx + r * .45 * math.cos(ah), cy + r * .45 * math.sin(ah), INK, 6)
        body += _l(cx, cy, cx + r * .68 * math.cos(am), cy + r * .68 * math.sin(am), BIRU_M, 3.5)
        body += _c(cx, cy, 5, INK)
        body += _t(cx, 196, ket, weight=700)
        alt.append(f"{ket}: jarum pendek di sekitar angka {hh % 12 or 12}, jarum panjang di angka {mm // 5 or 12}")
    return _svg(200 * len(items) - 10, 208, body, "Jam analog. " + "; ".join(alt))


def korek(n=3):
    """Pola persegi dari batang korek api: susunan ke-1..n."""
    body, x, s = "", 16, 38
    for k in range(1, n + 1):
        for i in range(k):
            px = x + i * s
            for seg in [((px + 4, 20), (px + s - 4, 20)), ((px + 4, 20 + s), (px + s - 4, 20 + s))]:
                body += _l(*seg[0], *seg[1], "#b45309", 5)
        for i in range(k + 1):
            px = x + i * s
            body += _l(px, 24, px, 16 + s, "#b45309", 5)
        body += _t(x + k * s / 2, 92, f"Susunan {k}")
        x += k * s + 52
    return _svg(x - 30, 104, body, f"Pola batang korek api membentuk deret persegi, susunan 1 sampai {n} berisi 1 sampai {n} persegi")


def titik_persegi_panjang(n=3):
    """Pola titik: susunan ke-k berukuran k x (k+1)."""
    body, x = "", 24
    for k in range(1, n + 1):
        for i in range(k + 1):
            for j in range(k):
                body += _c(x + i * 22, 20 + (n - 1 - j) * 22, 7, UNGU_M, UNGU_M)
        body += _t(x + k * 11, 20 + n * 22 + 12, f"Pola {k}")
        x += (k + 1) * 22 + 46
    return _svg(x - 30, 20 + n * 22 + 26, body, "Pola titik: pola 1 berisi 2 titik, pola 2 berisi 6 titik, pola 3 berisi 12 titik")


def timbangan(kiri, kanan):
    body = _p([(230, 122), (205, 170), (255, 170)], "#e5e7eb") + _l(70, 120, 390, 120, INK, 5)
    for cx, isi in ((110, kiri), (350, kanan)):
        body += _l(cx - 90, 108, cx + 90, 108, INK, 4) + _l(cx, 108, cx, 120, INK, 4)
        x = cx - len(isi) * 22
        for lab in isi:
            if lab.endswith("kg") or lab.endswith(" g"):
                body += _r(x + 2, 66, 40, 42, "#d1d5db") + _t(x + 22, 92, lab, size=12, weight=700)
            else:
                body += _c(x + 22, 87, 20, JINGGA, JINGGA_M, 2) + _t(x + 22, 93, lab, weight=700)
            x += 44
    return _svg(460, 180, body, f"Timbangan seimbang. Kiri: {', '.join(kiri)}. Kanan: {', '.join(kanan)}.")


# ---------------------------------------------------------------- geometri & pengukuran
def bangun(titik, sisi, w, h, alt, isi=BIRU, dalam=(), garis_putus=(), teks=()):
    """Poligon bebas dalam koordinat piksel. sisi/teks = [(x,y,label)].
    dalam = [(titik, warna)], garis_putus = [(x1,y1,x2,y2)]."""
    body = _p(titik, isi)
    for pts, warna in dalam:
        body += _p(pts, warna)
    for seg in garis_putus:
        body += _l(*seg, dash="6 5")
    for x, y, lab in list(sisi) + list(teks):
        body += _t(x, y, lab)
    return _svg(w, h, body, alt)


def persegi_panjang(p, l, pl, ll, alt=None):
    s = min(300 / p, 170 / l)
    W, H = p * s, l * s
    pts = [(20, 14), (20 + W, 14), (20 + W, 14 + H), (20, 14 + H)]
    return bangun(pts, [(20 + W / 2, 14 + H + 24, pl), (20 + W + 36, 14 + H / 2 + 5, ll)], int(W) + 100, int(H) + 50,
                  alt or f"Persegi panjang dengan panjang {pl} dan lebar {ll}")


def balok(p, l, t, lp, ll, lt):
    s = min(230 / (p + l * .5), 170 / (t + l * .35))
    P, T, dx, dy = p * s, t * s, l * s * .55, l * s * .38
    x, y = 70, 24 + dy
    f = [(x, y), (x + P, y), (x + P, y + T), (x, y + T)]
    top = [(x, y), (x + dx, y - dy), (x + P + dx, y - dy), (x + P, y)]
    side = [(x + P, y), (x + P + dx, y - dy), (x + P + dx, y + T - dy), (x + P, y + T)]
    body = _p(f, BIRU) + _p(top, "#eff6ff") + _p(side, "#bfdbfe")
    body += _t(x + P / 2, y + T + 22, lp) + _t(x + P + dx / 2 + 12, y + T - dy / 2 + 14, ll, "start") + _t(x - 8, y + T / 2 + 5, lt, "end")
    return _svg(int(x + P + dx + 80), int(y + T + 36), body, f"Balok dengan panjang {lp}, lebar {ll}, tinggi {lt}")


def tabung(ld, lt, air=None):
    cx, rx, ry, top, bot = 120, 70, 20, 36, 200
    body = f'<path d="M{cx-rx},{top} V{bot} A{rx},{ry} 0 0 0 {cx+rx},{bot} V{top}" fill="{BIRU}" stroke="{INK}" stroke-width="1.6"/>'
    body += f'<ellipse cx="{cx}" cy="{top}" rx="{rx}" ry="{ry}" fill="#eff6ff" stroke="{INK}" stroke-width="1.6"/>'
    body += f'<path d="M{cx-rx},{bot} A{rx},{ry} 0 0 1 {cx+rx},{bot}" fill="none" stroke="{INK}" stroke-dasharray="6 5"/>'
    body += _l(cx, top, cx + rx, top) + _c(cx, top, 3, INK) + _t(cx + rx / 2, top - 4, ld, size=14)
    body += _l(cx + rx + 18, top, cx + rx + 18, bot) + _t(cx + rx + 26, (top + bot) / 2, lt, "start")
    return _svg(290, 234, body, f"Tabung dengan {ld} dan tinggi {lt}")


def prisma_segitiga(a, t, p):
    A, B, C = (40, 170), (170, 170), (40, 74)
    d = (150, -48)
    mv = lambda q: (q[0] + d[0], q[1] + d[1])
    body = _p([A, B, mv(B), mv(A)], "#eff6ff") + _p([C, B, mv(B), mv(C)], "#bfdbfe") + _p([A, B, C], BIRU)
    body += _l(*A, *mv(A), dash="6 5") + _l(*mv(A), *mv(C), dash="6 5") + _l(*mv(A), *mv(B), dash="6 5")
    body += _p([(40, 158), (52, 158), (52, 170)], "none")
    body += _t(105, 192, a) + _t(32, 126, t, "end") + _t(262, 162, p, "start")
    return _svg(370, 204, body, f"Prisma segitiga siku-siku dengan alas segitiga {a}, tinggi segitiga {t}, panjang prisma {p}")


def kubus_satuan(tinggi):
    """tinggi[i][j] = jumlah kubus pada baris i (belakang->depan) kolom j."""
    s, dx, dy = 36, 20, 15
    nb, nk = len(tinggi), len(tinggi[0])
    mt = max(map(max, tinggi))
    ox, oy = 14 + nb * dx, 14 + mt * s + nb * dy
    body = ""
    for i in range(nb):
        for j in range(nk):
            for z in range(tinggi[i][j]):
                x = ox + j * s - (i + 1) * dx + dx
                y = oy - (nb - i - 1) * dy - (z + 1) * s
                x = ox - (i + 1) * dx + j * s
                y = oy - (nb - 1 - i) * dy - (z + 1) * s
                body += _p([(x, y), (x + s, y), (x + s, y + s), (x, y + s)], BIRU)
                body += _p([(x, y), (x + dx, y - dy), (x + s + dx, y - dy), (x + s, y)], "#eff6ff")
                body += _p([(x + s, y), (x + s + dx, y - dy), (x + s + dx, y + s - dy), (x + s, y + s)], "#93c5fd")
    total = sum(map(sum, tinggi))
    return _svg(ox + nk * s + 30, oy + 16, body, f"Tumpukan kubus satuan ({total} kubus)")


def jaring_kubus(sel, s=56):
    """sel = {(kolom,baris): label}."""
    mc = max(c for c, _ in sel) + 1
    mr = max(r for _, r in sel) + 1
    body = ""
    for (c, r), lab in sel.items():
        body += _r(10 + c * s, 10 + r * s, s, s, BIRU) + _t(10 + c * s + s / 2, 10 + r * s + s / 2 + 8, lab, size=22, weight=700)
    return _svg(mc * s + 20, mr * s + 20, body, "Jaring-jaring kubus dengan sisi berlabel " + ", ".join(sel.values()))


def jaring_pilihan(daftar, s=30):
    """daftar = [(nama, [(c,r),...])] -> beberapa rangkaian 6 persegi."""
    x, body, hm = 12, "", 0
    for nama, cells in daftar:
        mc = max(c for c, _ in cells) + 1
        mr = max(r for _, r in cells) + 1
        for c, r in cells:
            body += _r(x + c * s, 10 + r * s, s, s, BIRU)
        body += _t(x + mc * s / 2, 0, "")
        daftar_x = x + mc * s / 2
        body += f"<!--{nama}-->"
        hm = max(hm, mr)
        x += mc * s + 36
    x = 12
    for nama, cells in daftar:
        mc = max(c for c, _ in cells) + 1
        body += _t(x + mc * s / 2, hm * s + 36, nama, weight=700)
        x += mc * s + 36
    return _svg(x - 20, hm * s + 48, body, "Beberapa rangkaian enam persegi: " + ", ".join(n for n, _ in daftar))


def sel_lantai(cols, rows, pl, ll, s=28):
    body = ""
    for i in range(cols):
        for j in range(rows):
            body += _r(20 + i * s, 14 + j * s, s, s, "#f3f4f6", "#6b7280", 1)
    body += _t(20 + cols * s / 2, rows * s + 38, pl) + _t(28 + cols * s, 14 + rows * s / 2, ll, "start")
    return _svg(cols * s + 100, rows * s + 50, body, f"Lantai berukuran {pl} kali {ll}")


def peta(titik, ruas, w=480, h=250):
    """titik = {nama:(x,y)}, ruas = [(a,b,label)]."""
    body = ""
    for a, b, lab in ruas:
        (x1, y1), (x2, y2) = titik[a], titik[b]
        body += _l(x1, y1, x2, y2, "#6b7280", 3)
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        body += _r(mx - len(lab) * 4.4, my - 12, len(lab) * 8.8, 22, "#fff", "none") + _t(mx, my + 4, lab, size=15)
    for nama, (x, y) in titik.items():
        lw = len(nama) * 9 + 18
        body += _r(x - lw / 2, y - 16, lw, 32, JINGGA, JINGGA_M) + _t(x, y + 5, nama, weight=700)
    return _svg(w, h, body, "Denah: " + ", ".join(f"{a} ke {b} {l}" for a, b, l in ruas))


# ---------------------------------------------------------------- GeoGebra
def ggb(cmd, alt, w=420, h=300, grid=0, axes=0, **kw):
    params = {"cmd": cmd, "w": w, "h": h, "grid": grid, "axes": axes, "scale": 2, "fs": 13, **kw}
    return {"jenis": "ggb", "params": params, "w": w, "h": h, "alt": alt}


def sinar(derajat, r=4):
    a = math.radians(derajat)
    return f"({r*math.cos(a):.4f},{r*math.sin(a):.4f})"
