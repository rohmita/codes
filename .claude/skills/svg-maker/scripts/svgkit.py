#!/usr/bin/env python3
"""
svgkit — helper kecil untuk membangun diagram SVG yang rapi (statis atau animasi).

    import sys; sys.path.insert(0, "<folder skill>/scripts")
    from svgkit import *

    c = Canvas(title="Alur pendaftaran", desc="Flowchart tiga langkah pendaftaran")
    g = Grid(x0=0, y0=0, col=260, row=130)
    a = c.node(*g(0, 0), "Mulai", shape="pill", color="green")
    b = c.node(*g(0, 1), "Isi formulir", shape="parallelogram")
    d = c.node(*g(0, 2), "Data lengkap?", shape="diamond", color="amber")
    c.edge(a, b); c.edge(b, d)
    c.heading("Alur Pendaftaran", "Contoh flowchart")
    c.fit(aspect=16/9)          # viewBox pas dengan isi, rasio slide
    c.save("alur.svg")

Prinsip:
- Posisi node = TITIK PUSAT. Ukuran node dihitung dari teks yang dibungkus otomatis
  (max_width). Jangan menebak lebar kotak sendiri.
- Konektor (edge) berhenti tepat di tepi bentuk; panah tidak menembus kotak.
- Semua atribut warna ditulis sebagai atribut presentasi (fill=, stroke=) agar tetap
  benar di PowerPoint/Inkscape; CSS hanya dipakai untuk animasi.
- Animasi (reveal/flow) mengubah tampilan sementara saja; keadaan dasar SVG = gambar
  lengkap, sehingga penampil statis (PowerPoint, rsvg) tetap menampilkan semuanya.

Layout siap pakai: tree, mindmap, fishbone, cycle, timeline, pyramid, Grid.
Bantuan teks: text_width, wrap. Jalankan `python3 svgkit.py` untuk demo kecil.
"""
from __future__ import annotations

import html
import math
import unicodedata

__all__ = [
    "Canvas", "Node", "Edge", "Grid", "PALETTE", "SERIES", "FONT", "SYMBOL_FONT", "symbol_fallback", "INK", "MUTED", "LINE", "BG",
    "text_width", "wrap", "tree", "mindmap", "fishbone", "cycle", "timeline", "pyramid",
]

# --------------------------------------------------------------------------- gaya
# Gaya buku teks sekolah: serif Cambria. Caladea = metrik identik Cambria (Linux/ChromeOS).
FONT = "Cambria, Caladea, Georgia, 'Times New Roman', serif"
# Font cadangan untuk simbol (panah, ⇒, ≤, ∞, …) yang tidak ada di semua font serif.
SYMBOL_FONT = "'Cambria Math', 'Segoe UI Symbol', 'DejaVu Sans', Arial, sans-serif"
SYMBOLS = "→←↔⇒⇐⇔↑↓≤≥≠≈∞∑∫√∆∂∈∉⊂⊃∩∪"
INK = "#1F2937"      # teks utama (kontras 14:1 di putih)
MUTED = "#4B5563"    # teks sekunder (7.5:1)
LINE = "#64748B"     # konektor default (4.7:1)
BG = "#FFFFFF"
LINE_HEIGHT = 1.25

# tint = isian lembut, base = garis/aksen, solid = isian tegas (teks putih >= 5:1),
# ink = teks gelap di atas tint (>= 8:1). Semua kombinasi sudah dicek kontrasnya.
PALETTE = {
    "blue":   {"tint": "#E7EFFC", "base": "#3A72DB", "solid": "#2A5BB8", "ink": "#173A7A"},
    "teal":   {"tint": "#DFF3F0", "base": "#1C9785", "solid": "#0F6E60", "ink": "#0B4D44"},
    "green":  {"tint": "#E6F4E2", "base": "#46A043", "solid": "#2E7A2B", "ink": "#1E531C"},
    "amber":  {"tint": "#FDF1DA", "base": "#E0940F", "solid": "#975A00", "ink": "#6B3F00"},
    "coral":  {"tint": "#FCE7E3", "base": "#DE5846", "solid": "#B5382A", "ink": "#7A2317"},
    "purple": {"tint": "#F0E9FB", "base": "#8257D6", "solid": "#653CB8", "ink": "#41237E"},
    "pink":   {"tint": "#FBE6EF", "base": "#D14D88", "solid": "#A8326A", "ink": "#6B1D42"},
    "slate":  {"tint": "#EEF1F5", "base": "#64748B", "solid": "#334155", "ink": "#1E293B"},
}
SERIES = ["blue", "teal", "amber", "coral", "purple", "green", "pink", "slate"]


def pal(color):
    """Kembalikan dict warna (tint/base/solid/ink). Terima nama palet atau hex."""
    if isinstance(color, dict):
        return color
    if color in PALETTE:
        return PALETTE[color]
    if isinstance(color, str) and color.startswith("#"):
        return {"tint": BG, "base": color, "solid": color, "ink": INK}
    return PALETTE["blue"]


# --------------------------------------------------------------------------- teks
_CW = {}
for _chars, _w in [
    ("'", 191), ("ijl|", 222), (" !,./:;If[]\\t", 278), ('"', 355), ("()-r`{}", 333), ("*", 389),
    ("^", 469), ("ckJsvxyz_", 500), ("0123456789abdeghnopquL?$#", 556), ("+<=>~", 584),
    ("FTZ", 611), ("ABEKPSVXY&", 667), ("CDHNRUw", 722), ("GOQ", 778), ("Mm", 833), ("%", 889),
    ("W", 944), ("@", 1015), ("–", 556), ("—", 1000), ("•", 350), ("°", 400), ("→", 1000), ("×", 584),
]:
    for _ch in _chars:
        _CW[_ch] = _w


def text_width(s, size=16, weight=400):
    """Perkiraan lebar teks (px). Sengaja melebihkan: ±15 % lebih lebar dari Cambria/Caladea
    dan masih aman untuk Georgia/Arial, agar teks tidak keluar kotak."""
    total = 0
    for ch in str(s):
        w = _CW.get(ch)
        if w is None:
            w = _CW.get(unicodedata.normalize("NFD", ch)[:1])
        if w is None:
            w = 1000 if unicodedata.east_asian_width(ch) in ("W", "F") else 600
        total += w
    k = 1.06 * (1.07 if weight >= 600 else 1.03 if weight >= 500 else 1.0)
    return total / 1000.0 * size * k


def _greedy(words, max_width, size, weight):
    lines, line = [], words[0]
    for w in words[1:]:
        cand = line + " " + w
        if text_width(cand, size, weight) <= max_width:
            line = cand
        else:
            lines.append(line)
            line = w
    lines.append(line)
    return lines


def wrap(text, max_width=None, size=16, weight=400, balance=True):
    """Bungkus teks menjadi daftar baris. '\\n' memaksa baris baru.
    balance=True meratakan panjang baris (tidak ada satu kata menggantung)."""
    out = []
    for para in str(text).split("\n"):
        words = para.split()
        if not words:
            out.append("")
            continue
        if not max_width:
            out.append(" ".join(words))
            continue
        lines = _greedy(words, max_width, size, weight)
        if balance and len(lines) > 1:
            lo = max(text_width(w, size, weight) for w in words)
            hi = max_width
            for _ in range(14):
                mid = (lo + hi) / 2
                if len(_greedy(words, mid, size, weight)) <= len(lines):
                    hi = mid
                else:
                    lo = mid
            lines = _greedy(words, hi + 0.5, size, weight)
        out.extend(lines)
    return out


def _f(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def esc(s):
    return html.escape(str(s), quote=True)


def _text_svg(lines, x, cy, size, weight=400, color=INK, anchor="middle", lh=LINE_HEIGHT,
              italic=False, extra=""):
    """Blok teks multi-baris yang PUSAT VERTIKALNYA di cy."""
    n = len(lines)
    y0 = cy - (n - 1) * lh * size / 2 + 0.35 * size
    a = f'font-size="{_f(size)}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}"'
    if italic:
        a += ' font-style="italic"'
    if n == 1:
        return f'<text x="{_f(x)}" y="{_f(y0)}" {a}{extra}>{esc(lines[0])}</text>'
    sp = "".join(f'<tspan x="{_f(x)}" y="{_f(y0 + i * lh * size)}">{esc(t)}</tspan>'
                 for i, t in enumerate(lines))
    return f"<text {a}{extra}>{sp}</text>"


def _block_w(lines, size, weight):
    return max([text_width(t, size, weight) for t in lines] or [0])


# --------------------------------------------------------------------------- geometri
_SIDE = {"top": (0, -1), "bottom": (0, 1), "left": (-1, 0), "right": (1, 0)}


def _unit(dx, dy):
    d = math.hypot(dx, dy) or 1.0
    return dx / d, dy / d


class Node:
    """Bentuk dengan pusat (cx, cy), lebar w, tinggi h. Atribut: x, y, right, bottom."""

    def __init__(self, cx, cy, w, h, shape, id, color="blue"):
        self.cx, self.cy, self.w, self.h, self.shape, self.id, self.color = cx, cy, w, h, shape, id, color

    x = property(lambda s: s.cx - s.w / 2)
    y = property(lambda s: s.cy - s.h / 2)
    right = property(lambda s: s.cx + s.w / 2)
    bottom = property(lambda s: s.cy + s.h / 2)
    center = property(lambda s: (s.cx, s.cy))

    def contains(self, px, py):
        dx, dy = px - self.cx, py - self.cy
        a, b = self.w / 2, self.h / 2
        s = self.shape
        if s in ("circle", "ellipse"):
            return (dx / a) ** 2 + (dy / b) ** 2 <= 1
        if s == "diamond":
            return abs(dx) / a + abs(dy) / b <= 1
        if abs(dy) > b:
            return False
        if s == "pill":
            r = b
            if abs(dx) <= a - r:
                return True
            ox = (a - r) * (1 if dx > 0 else -1)
            return (dx - ox) ** 2 + dy ** 2 <= r * r
        if s == "hexagon":
            e = self.h * 0.28
            return abs(dx) <= a - e * abs(dy) / b
        if s == "parallelogram":
            sk = self.h * 0.28
            t = (py - self.y) / self.h
            return self.x + sk * (1 - t) <= px <= self.right - sk * t
        return abs(dx) <= a

    def _exit(self, ox, oy, dx, dy):
        dx, dy = _unit(dx, dy)
        lo, hi = 0.0, (self.w + self.h) * 2
        for _ in range(40):
            mid = (lo + hi) / 2
            if self.contains(ox + dx * mid, oy + dy * mid):
                lo = mid
            else:
                hi = mid
        return (ox + dx * lo, oy + dy * lo)

    def toward(self, px, py):
        """Titik di tepi bentuk pada garis dari pusat ke (px, py)."""
        return self._exit(self.cx, self.cy, px - self.cx, py - self.cy)

    def anchor(self, side, offset=0):
        """Titik di tepi: side = top|bottom|left|right; offset menggeser sepanjang sisi."""
        dx, dy = _SIDE[side]
        if dx == 0:
            off = max(-self.w / 2 + 1, min(self.w / 2 - 1, offset))
            return self._exit(self.cx + off, self.cy, dx, dy)
        off = max(-self.h / 2 + 1, min(self.h / 2 - 1, offset))
        return self._exit(self.cx, self.cy + off, dx, dy)

    def __repr__(self):
        return f"Node({self.id!r}, cx={self.cx:.0f}, cy={self.cy:.0f}, w={self.w:.0f}, h={self.h:.0f})"


class Edge:
    def __init__(self, id, points):
        self.id, self.points = id, points

    def __repr__(self):
        return f"Edge({self.id!r})"


class Grid:
    """Grid(x0, y0, col, row)(c, r) -> (x, y) pusat sel. Untuk flowchart & diagram blok."""

    def __init__(self, x0=0, y0=0, col=240, row=120):
        self.x0, self.y0, self.col, self.row = x0, y0, col, row

    def __call__(self, c, r):
        return (self.x0 + c * self.col, self.y0 + r * self.row)


def _node_size(text, shape, size, weight, max_width, sub, sub_size, pad):
    mw = max_width * (0.72 if shape == "diamond" else 1.0) if max_width else None
    lines = wrap(text, mw, size, weight) if text != "" else []
    sub_lines = wrap(sub, mw, sub_size, 400) if sub else []
    tw = max(_block_w(lines, size, weight), _block_w(sub_lines, sub_size, 400))
    th = len(lines) * LINE_HEIGHT * size + (6 + len(sub_lines) * LINE_HEIGHT * sub_size if sub_lines else 0)
    px, py = pad
    if shape == "circle":
        r = math.hypot(tw / 2, th / 2) + max(px, py) * 0.6
        w = h = 2 * r
    elif shape == "ellipse":
        w = tw * 1.42 + px * 1.2
        h = th * 1.42 + py * 1.2
    elif shape == "diamond":
        k = 1.7
        b = tw / (2 * k) + th / 2 + py * 0.6
        w, h = 2 * k * b, 2 * b
    else:
        w, h = tw + 2 * px, th + 2 * py
        if shape == "pill":
            w += h * 0.25
        elif shape in ("hexagon", "parallelogram"):
            w += h * 0.56
        elif shape == "cylinder":
            h += 18
    return w, h, lines, sub_lines


# --------------------------------------------------------------------------- kanvas
class Canvas:
    """Kanvas SVG. width/height hanya ukuran awal; c.fit() menyesuaikan viewBox ke isi."""

    def __init__(self, width=1280, height=720, title="", desc="", bg=BG, font=FONT):
        self.width, self.height = width, height
        self.title, self.desc, self.bg, self.font = title, desc, bg, font
        self.layers = {"back": [], "edges": [], "nodes": [], "front": []}
        self.defs, self.css = [], []
        self._markers = {}
        self._n = 0
        self._bboxes = []
        self.viewbox = (0, 0, width, height)
        self._heading = None
        self._caption = None
        self._content_top = None
        self.nodes = {}
        self._animated = False

    # ---- dasar
    def uid(self, prefix="e"):
        self._n += 1
        return f"{prefix}{self._n}"

    def _bb(self, x0, y0, x1, y1):
        self._bboxes.append((min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)))

    def add(self, svg, layer="front", bbox=None):
        """Sisipkan SVG mentah (string). bbox=(x0,y0,x1,y1) agar ikut dihitung c.fit()."""
        self.layers[layer].append(svg)
        if bbox:
            self._bb(*bbox)

    def add_def(self, svg):
        """Tambah isi <defs> (gradien, pola, simbol, path untuk animateMotion)."""
        self.defs.append(svg)

    def add_css(self, css):
        """Tambah CSS (biasanya @keyframes). Aturan prefers-reduced-motion ditambah otomatis."""
        self.css.append(css)
        self._animated = True

    def marker(self, color):
        mid = "ah-" + color.lstrip("#")
        if mid not in self._markers:
            self._markers[mid] = (
                f'<marker id="{mid}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" '
                f'markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth">'
                f'<path d="M0,0 L10,5 L0,10 L2.6,5 z" fill="{color}"/></marker>')
        return mid

    # ---- teks bebas
    def text(self, x, y, s, size=18, weight=400, color=INK, anchor="middle", max_width=None,
             valign="middle", italic=False, id=None, layer="front", lh=LINE_HEIGHT):
        """Teks dengan pembungkusan. valign: middle (y = pusat), top (y = tepi atas),
        baseline (y = baseline baris pertama). Mengembalikan bbox (x0,y0,x1,y1)."""
        lines = wrap(s, max_width, size, weight)
        n = len(lines)
        bh = n * lh * size
        if valign == "top":
            cy = y + bh / 2
        elif valign == "baseline":
            cy = y - 0.35 * size + (n - 1) * lh * size / 2
        else:
            cy = y
        extra = f' id="{id}"' if id else ""
        self.layers[layer].append(_text_svg(lines, x, cy, size, weight, color, anchor, lh, italic, extra))
        bw = _block_w(lines, size, weight)
        x0 = x - bw / 2 if anchor == "middle" else (x - bw if anchor == "end" else x)
        bb = (x0, cy - bh / 2, x0 + bw, cy + bh / 2)
        self._bb(*bb)
        return bb

    def heading(self, title, subtitle=None, size=30, align="center"):
        """Judul diagram; diletakkan di atas isi saat save (pakai c.fit() agar ada ruang)."""
        self._heading = (title, subtitle, size, align)

    def caption(self, text, number=None, size=18):
        """Keterangan gambar ala buku teks, di BAWAH gambar, rata tengah:
        **Gambar 1.2** Teks singkat. Isi teks: frasa pendek (≤ ±8 kata), bukan penjelasan.
        number=None -> hanya teks; number="1.2" -> diawali "Gambar 1.2" tebal."""
        self._caption = (text, number, size)

    # ---- node
    def node(self, cx, cy, text="", shape="round", color="blue", style="soft", size=18, weight=None,
             max_width=220, w=None, h=None, pad=(18, 12), sub=None, sub_size=None, id=None,
             fill=None, stroke=None, text_color=None, stroke_width=2, dashed=False, layer="nodes"):
        """Kotak/bentuk berlabel yang diposisikan di PUSAT (cx, cy).

        shape : rect | round | pill | circle | ellipse | diamond | parallelogram | hexagon | cylinder
        style : soft (isian tint + garis warna) | solid (isian tegas, teks putih) |
                outline (isian putih) | plain (tanpa isian/garis)
        sub   : teks kedua yang lebih kecil di bawah teks utama
        w/h   : paksa ukuran (default dihitung dari teks)."""
        p = pal(color)
        weight = weight or (600 if style in ("solid", "soft") else 500)
        sub_size = sub_size or round(size * 0.8)
        nw, nh, lines, sub_lines = _node_size(text, shape, size, weight, max_width, sub, sub_size, pad)
        w, h = w or nw, h or nh
        if shape == "circle":
            w = h = max(w, h)
        if text and w < nw * 0.98:   # lebar dipaksa lebih kecil: bungkus ulang
            lines = wrap(text, w - 2 * pad[0], size, weight)
        if style == "solid":
            f_, s_, t_ = p["solid"], p["solid"], "#FFFFFF"
        elif style == "outline":
            f_, s_, t_ = BG, p["base"], p["ink"]
        elif style == "plain":
            f_, s_, t_ = "none", "none", p["ink"]
        else:
            f_, s_, t_ = p["tint"], p["base"], p["ink"]
        f_, s_, t_ = fill or f_, stroke or s_, text_color or t_
        x, y = cx - w / 2, cy - h / 2
        sa = f'fill="{f_}" stroke="{s_}" stroke-width="{_f(stroke_width)}"'
        if dashed:
            sa += ' stroke-dasharray="6 5"'
        if s_ == "none":
            sa = f'fill="{f_}"'
        if shape in ("rect", "round", "pill"):
            rx = {"rect": 4, "round": min(12, h / 4), "pill": h / 2}[shape]
            body = f'<rect x="{_f(x)}" y="{_f(y)}" width="{_f(w)}" height="{_f(h)}" rx="{_f(rx)}" {sa}/>'
        elif shape == "circle":
            body = f'<circle cx="{_f(cx)}" cy="{_f(cy)}" r="{_f(w / 2)}" {sa}/>'
        elif shape == "ellipse":
            body = f'<ellipse cx="{_f(cx)}" cy="{_f(cy)}" rx="{_f(w / 2)}" ry="{_f(h / 2)}" {sa}/>'
        elif shape == "diamond":
            pts = [(cx, y), (x + w, cy), (cx, y + h), (x, cy)]
            body = f'<polygon points="{" ".join(f"{_f(a)},{_f(b)}" for a, b in pts)}" {sa} stroke-linejoin="round"/>'
        elif shape == "hexagon":
            e = h * 0.28
            pts = [(x + e, y), (x + w - e, y), (x + w, cy), (x + w - e, y + h), (x + e, y + h), (x, cy)]
            body = f'<polygon points="{" ".join(f"{_f(a)},{_f(b)}" for a, b in pts)}" {sa} stroke-linejoin="round"/>'
        elif shape == "parallelogram":
            sk = h * 0.28
            pts = [(x + sk, y), (x + w, y), (x + w - sk, y + h), (x, y + h)]
            body = f'<polygon points="{" ".join(f"{_f(a)},{_f(b)}" for a, b in pts)}" {sa} stroke-linejoin="round"/>'
        elif shape == "cylinder":
            ry = min(10, h * 0.14)
            body = (f'<path d="M{_f(x)},{_f(y + ry)} A{_f(w / 2)},{_f(ry)} 0 0 1 {_f(x + w)},{_f(y + ry)} '
                    f'V{_f(y + h - ry)} A{_f(w / 2)},{_f(ry)} 0 0 1 {_f(x)},{_f(y + h - ry)} Z" {sa}/>'
                    f'<path d="M{_f(x)},{_f(y + ry)} A{_f(w / 2)},{_f(ry)} 0 0 0 {_f(x + w)},{_f(y + ry)}" '
                    f'fill="none" stroke="{s_}" stroke-width="{_f(stroke_width)}"/>')
        else:
            raise ValueError(f"shape tidak dikenal: {shape}")
        tcy = cy + (5 if shape == "cylinder" else 0)
        # sedikit turunkan teks di dalam bentuk berujung runcing atas (segitiga visual)
        nid = id or self.uid("n")
        parts = [f'<g id="{nid}">', body]
        main_h = len(lines) * LINE_HEIGHT * size
        sub_h = (6 + len(sub_lines) * LINE_HEIGHT * sub_size) if sub_lines else 0
        top = tcy - (main_h + sub_h) / 2
        if lines:
            parts.append(_text_svg(lines, cx, top + main_h / 2, size, weight, t_))
        if sub_lines:
            sc = t_ if style == "solid" else MUTED if style in ("outline", "plain") else p["ink"]
            parts.append(_text_svg(sub_lines, cx, top + main_h + 6 + (sub_h - 6) / 2, sub_size, 400, sc))
        parts.append("</g>")
        self.layers[layer].append("".join(parts))
        nd = Node(cx, cy, w, h, shape, nid, color)
        self.nodes[nid] = nd
        self._bb(x, y, x + w, y + h)
        return nd

    def measure(self, text, shape="round", size=18, weight=600, max_width=220, sub=None,
                sub_size=None, pad=(18, 12)):
        """(w, h) yang akan dipakai node() — untuk merencanakan tata letak."""
        w, h, _, _ = _node_size(text, shape, size, weight, max_width, sub, sub_size or round(size * 0.8), pad)
        return (w, h) if shape != "circle" else (max(w, h), max(w, h))

    # ---- konektor
    def _end(self, obj, side, offset, other):
        """(titik, arah keluar) untuk ujung konektor."""
        if isinstance(obj, Node):
            if side:
                return obj.anchor(side, offset), _SIDE[side]
            p = obj.toward(*other)
            return p, _unit(other[0] - obj.cx, other[1] - obj.cy)
        p = (float(obj[0]), float(obj[1]))
        if side:
            return p, _SIDE[side]
        return p, _unit(other[0] - p[0], other[1] - p[1])

    def edge(self, a, b, label=None, route="straight", from_side=None, to_side=None, from_offset=0,
             to_offset=0, via=None, mid=None, color=LINE, width=2, dashed=False, arrow="end",
             label_pos=None, label_size=14, curve=0.5, id=None, layer="edges", opacity=1):
        """Konektor dari a ke b. a/b = Node atau titik (x, y).

        route : straight | ortho (siku, sudut membulat) | curve (Bezier halus)
        from_side/to_side : top|bottom|left|right (default dipilih otomatis)
        via   : titik-titik antara [(x,y), ...] untuk rute manual (mis. loop balik)
        mid   : koordinat segmen tengah rute ortho (y untuk vertikal, x untuk horizontal)
        arrow : end | start | both | none.
        label_pos : 0–1 sepanjang jalur (default: tengah; ortho: tengah segmen terpanjang)."""
        ca = a.center if isinstance(a, Node) else a
        cb = b.center if isinstance(b, Node) else b
        if route in ("ortho", "curve") and (from_side is None or to_side is None):
            dx, dy = cb[0] - ca[0], cb[1] - ca[1]
            vertical = abs(dy) >= abs(dx) if route == "ortho" else abs(dy) > abs(dx)
            if vertical:
                fs, ts = ("bottom", "top") if dy > 0 else ("top", "bottom")
            else:
                fs, ts = ("right", "left") if dx > 0 else ("left", "right")
            from_side, to_side = from_side or fs, to_side or ts
        tgt_a = via[0] if via else cb
        tgt_b = via[-1] if via else ca
        p1, d1 = self._end(a, from_side, from_offset, tgt_a)
        p2, d2 = self._end(b, to_side, to_offset, tgt_b)
        if route == "straight" and not via:
            if isinstance(a, Node) and not from_side:
                p1 = a.toward(*(p2 if not isinstance(b, Node) else cb))
            if isinstance(b, Node) and not to_side:
                p2 = b.toward(*(p1 if not isinstance(a, Node) else ca))
        sw = width
        head_end = arrow in ("end", "both")
        head_start = arrow in ("start", "both")
        gap = 2.0
        cubic = None
        if route == "curve":
            dist = math.hypot(p2[0] - p1[0], p2[1] - p1[1])
            k = max(24.0, curve * (abs(p2[0] - p1[0]) if d1[1] == 0 else abs(p2[1] - p1[1])) or curve * dist)
            c1 = (p1[0] + d1[0] * k, p1[1] + d1[1] * k)
            c2 = (p2[0] + d2[0] * k, p2[1] + d2[1] * k)
            q1, q2 = p1, p2
            if head_end:
                u = _unit(p2[0] - c2[0], p2[1] - c2[1])
                q2 = (p2[0] - u[0] * (gap + 2.5 * sw), p2[1] - u[1] * (gap + 2.5 * sw))
            if head_start:
                u = _unit(p1[0] - c1[0], p1[1] - c1[1])
                q1 = (p1[0] - u[0] * (gap + 2.5 * sw), p1[1] - u[1] * (gap + 2.5 * sw))
            cubic = (q1, c1, c2, q2)
            d = f"M{_f(q1[0])},{_f(q1[1])} C{_f(c1[0])},{_f(c1[1])} {_f(c2[0])},{_f(c2[1])} {_f(q2[0])},{_f(q2[1])}"
            pts = [_bez(cubic, t / 24) for t in range(25)]
        else:
            if route == "ortho":
                pts = self._ortho(p1, d1, p2, d2, mid, via, a, b)
            else:
                pts = [p1] + [tuple(v) for v in (via or [])] + [p2]
            pts = _shorten(pts, (gap + 2.5 * sw) if head_end else 0, (gap + 2.5 * sw) if head_start else 0)
            d = _round_path(pts, 10 if route == "ortho" else 0)
        eid = id or self.uid("e")
        attrs = (f'fill="none" stroke="{color}" stroke-width="{_f(sw)}" stroke-linecap="round" '
                 f'stroke-linejoin="round"')
        if dashed:
            attrs += f' stroke-dasharray="{_f(sw * 3)} {_f(sw * 3)}"'
        if head_end:
            attrs += f' marker-end="url(#{self.marker(color)})"'
        if head_start:
            attrs += f' marker-start="url(#{self.marker(color)})"'
        op = f' opacity="{opacity}"' if opacity != 1 else ""
        parts = [f'<g id="{eid}"{op}>', f'<path class="ln" d="{d}" {attrs}/>']
        for px_, py_ in pts:
            self._bb(px_, py_, px_, py_)
        if label:
            if label_pos is None and route == "ortho" and len(pts) > 2:
                segs = [(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), i) for i in range(len(pts) - 1)]
                _, i = max(segs)
                lx, ly = (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2
            else:
                lx, ly = _point_at(pts, 0.5 if label_pos is None else label_pos)
            lines = wrap(label, 160, label_size, 600)
            lw = _block_w(lines, label_size, 600) + 12
            lh = len(lines) * LINE_HEIGHT * label_size + 6
            parts.append(f'<rect x="{_f(lx - lw / 2)}" y="{_f(ly - lh / 2)}" width="{_f(lw)}" height="{_f(lh)}" '
                         f'rx="5" fill="{self.bg or BG}"/>')
            parts.append(_text_svg(lines, lx, ly, label_size, 600, INK))
            self._bb(lx - lw / 2, ly - lh / 2, lx + lw / 2, ly + lh / 2)
        parts.append("</g>")
        self.layers[layer].append("".join(parts))
        return Edge(eid, pts)

    arrow = edge  # alias: c.arrow((x1,y1), (x2,y2)) untuk panah bebas di ilustrasi

    def _ortho(self, p1, d1, p2, d2, mid, via, a, b):
        if via:
            return _clean([p1] + [tuple(v) for v in via] + [p2])
        k = 26
        h1, h2 = d1[1] == 0, d2[1] == 0
        if h1 != h2:  # tegak lurus: satu belokan
            corner = (p2[0], p1[1]) if h1 else (p1[0], p2[1])
            v1 = (corner[0] - p1[0]) * d1[0] + (corner[1] - p1[1]) * d1[1]
            v2 = (corner[0] - p2[0]) * d2[0] + (corner[1] - p2[1]) * d2[1]
            if v1 > 0 and v2 > 0:
                return _clean([p1, corner, p2])
            q1 = (p1[0] + d1[0] * k, p1[1] + d1[1] * k)
            q2 = (p2[0] + d2[0] * k, p2[1] + d2[1] * k)
            corner = (q2[0], q1[1]) if not h1 else (q1[0], q2[1])
            return _clean([p1, q1, corner, q2, p2])
        if h1:  # keduanya horizontal
            if d1[0] == -d2[0]:
                ahead = (p2[0] - p1[0]) * d1[0] > 8
                if ahead:
                    mx = mid if mid is not None else (p1[0] + p2[0]) / 2
                    return _clean([p1, (mx, p1[1]), (mx, p2[1]), p2])
                q1 = (p1[0] + d1[0] * k, p1[1])
                q2 = (p2[0] + d2[0] * k, p2[1])
                if mid is not None:
                    my = mid
                elif isinstance(a, Node) and isinstance(b, Node) and (a.bottom < b.y or b.bottom < a.y):
                    my = (a.bottom + b.y) / 2 if a.bottom < b.y else (b.bottom + a.y) / 2   # lewat celah
                else:
                    ys = [n.bottom for n in (a, b) if isinstance(n, Node)] or [max(p1[1], p2[1])]
                    my = max(ys) + 30
                return _clean([p1, q1, (q1[0], my), (q2[0], my), q2, p2])
            x = mid if mid is not None else (max(p1[0], p2[0]) + k if d1[0] > 0 else min(p1[0], p2[0]) - k)
            return _clean([p1, (x, p1[1]), (x, p2[1]), p2])
        # keduanya vertikal
        if d1[1] == -d2[1]:
            ahead = (p2[1] - p1[1]) * d1[1] > 8
            if ahead:
                my = mid if mid is not None else (p1[1] + p2[1]) / 2
                return _clean([p1, (p1[0], my), (p2[0], my), p2])
            q1 = (p1[0], p1[1] + d1[1] * k)
            q2 = (p2[0], p2[1] + d2[1] * k)
            if mid is not None:
                mx = mid
            elif isinstance(a, Node) and isinstance(b, Node) and (a.right < b.x or b.right < a.x):
                mx = (a.right + b.x) / 2 if a.right < b.x else (b.right + a.x) / 2
            else:
                xs = [n.right for n in (a, b) if isinstance(n, Node)] or [max(p1[0], p2[0])]
                mx = max(xs) + 30
            return _clean([p1, q1, (mx, q1[1]), (mx, q2[1]), q2, p2])
        y = mid if mid is not None else (max(p1[1], p2[1]) + k if d1[1] > 0 else min(p1[1], p2[1]) - k)
        return _clean([p1, (p1[0], y), (p2[0], y), p2])

    # ---- label penunjuk (ilustrasi sains)
    def callout(self, px, py, tx, ty, text, size=16, weight=500, color=INK, line=LINE,
                max_width=200, dot=True, elbow=False, id=None):
        """Label dengan garis penunjuk dari titik (px,py) pada gambar ke teks di (tx,ty).
        Teks rata kiri bila tx > px, rata kanan bila tx < px. elbow=True: garis siku."""
        right = tx >= px
        anchor = "start" if right else "end"
        gx = tx - (6 if right else -6)
        nid = id or self.uid("c")
        if elbow:
            kx = px + (tx - px) * 0.35
            d = f"M{_f(px)},{_f(py)} L{_f(kx)},{_f(ty)} L{_f(gx)},{_f(ty)}"
        else:
            d = f"M{_f(px)},{_f(py)} L{_f(gx)},{_f(ty)}"
        parts = [f'<g id="{nid}">', f'<path d="{d}" fill="none" stroke="{line}" stroke-width="1.5"/>']
        if dot:
            parts.append(f'<circle cx="{_f(px)}" cy="{_f(py)}" r="3.5" fill="{line}"/>')
        lines = wrap(text, max_width, size, weight)
        tx2 = tx + (2 if right else -2)
        parts.append(_text_svg(lines, tx2, ty, size, weight, color, anchor))
        parts.append("</g>")
        self.layers["front"].append("".join(parts))
        bw = _block_w(lines, size, weight)
        bh = len(lines) * LINE_HEIGHT * size
        x0 = tx2 if right else tx2 - bw
        self._bb(min(px, x0), min(py, ty - bh / 2), max(px, x0 + bw), max(py, ty + bh / 2))
        return nid

    # ---- animasi
    def reveal(self, steps, start=0.4, step=0.8, fade=0.5, hold=3.0, effect="rise", loop=True, out=0.6):
        """Munculkan elemen bertahap pada SATU timeline induk yang berulang.
        steps : daftar; tiap item = Node/Edge/id atau list (muncul bersamaan).
        effect: rise | fade | pop.  loop=False: main sekali lalu diam.
        Mengembalikan durasi total (detik)."""
        n = len(steps)
        T = start + (n - 1) * step + fade + hold + (out if loop else 0)
        hid = {"rise": "opacity:0;transform:translateY(12px)", "fade": "opacity:0",
               "pop": "opacity:0;transform:scale(.85)"}[effect]
        rv = self.uid("rv")
        for i, item in enumerate(steps):
            items = item if isinstance(item, (list, tuple)) else [item]
            ids = [x.id if hasattr(x, "id") else str(x) for x in items]
            t0, t1 = start + i * step, start + i * step + fade
            p0, p1 = 100 * t0 / T, 100 * t1 / T
            name = f"{rv}_{i}"
            if loop:
                pe = 100 * (T - out) / T
                kf = (f"@keyframes {name}{{0%,{p0:.2f}%{{{hid}}}{p1:.2f}%,{pe:.2f}%{{opacity:1;transform:none}}"
                      f"100%{{opacity:0;transform:none}}}}")
                anim = f"{name} {T:.2f}s ease-out infinite both"
            else:
                kf = f"@keyframes {name}{{0%,{p0:.2f}%{{{hid}}}{p1:.2f}%,100%{{opacity:1;transform:none}}}}"
                anim = f"{name} {T:.2f}s ease-out 1 both"
            extra = "transform-box:fill-box;transform-origin:center;" if effect == "pop" else ""
            sel = ",".join(f"#{x}" for x in ids)
            self.add_css(kf + f"{sel}{{animation:{anim};{extra}}}")
        return T

    def flow(self, edges, dash=(10, 8), speed=60):
        """Garis putus-putus yang 'mengalir' searah konektor (arus, aliran data/energi).
        speed = piksel per detik."""
        period = dash[0] + dash[1]
        dur = period / speed
        name = self.uid("fl")
        ids = [e.id if hasattr(e, "id") else str(e) for e in (edges if isinstance(edges, (list, tuple)) else [edges])]
        sel = ",".join(f"#{x} .ln" for x in ids)
        da = f"stroke-dasharray:{dash[0]} {dash[1]}"
        self.add_css(f"@keyframes {name}{{from{{{da};stroke-dashoffset:0}}to{{{da};stroke-dashoffset:-{period}}}}}"
                     f"{sel}{{animation:{name} {dur:.3f}s linear infinite}}")

    # ---- keluaran
    def fit(self, margin=40, aspect=None, min_width=None, min_height=None):
        """Sesuaikan viewBox dengan isi (+ margin, + ruang judul). aspect=16/9 untuk slide."""
        if not self._bboxes:
            return self.viewbox
        x0 = min(b[0] for b in self._bboxes)
        y0 = min(b[1] for b in self._bboxes)
        x1 = max(b[2] for b in self._bboxes)
        y1 = max(b[3] for b in self._bboxes)
        self._content_top = y0
        if self._heading:
            t, sub, size, _ = self._heading
            hh = size * 1.25 + (size * 0.6 * 1.7 if sub else 0) + 26
            y0 -= hh
            need = max(text_width(t, size, 700), text_width(sub or "", size * 0.6, 400))
            cxm = (x0 + x1) / 2
            if x1 - x0 < need:
                x0, x1 = cxm - need / 2, cxm + need / 2
        self._content_bottom = y1
        if self._caption:
            text, num, csize = self._caption
            y1 += csize * 2.2
            need = text_width(("Gambar " + num + "  " if num else "") + text, csize, 400)
            cxm = (x0 + x1) / 2
            if x1 - x0 < need:
                x0, x1 = cxm - need / 2, cxm + need / 2
        x0, y0, x1, y1 = x0 - margin, y0 - margin, x1 + margin, y1 + margin
        w, h = x1 - x0, y1 - y0
        if min_width and w < min_width:
            x0 -= (min_width - w) / 2
            w = min_width
        if min_height and h < min_height:
            y0 -= (min_height - h) / 2
            h = min_height
        if aspect:
            if w / h < aspect:
                nw = h * aspect
                x0 -= (nw - w) / 2
                w = nw
            else:
                nh = w / aspect
                y0 -= (nh - h) / 2
                h = nh
        self.viewbox = (x0, y0, w, h)
        return self.viewbox

    def _heading_svg(self):
        if not self._heading:
            return ""
        t, sub, size, align = self._heading
        vx, vy, vw, vh = self.viewbox
        if self._content_top is not None:
            hh = size * 1.25 + (size * 0.6 * 1.7 if sub else 0) + 26
            ty = self._content_top - hh + size * 0.95
        else:
            ty = vy + 36 + size * 0.95
        if align == "left":
            x, anchor = vx + 40, "start"
        else:
            x, anchor = vx + vw / 2, "middle"
        out = (f'<text x="{_f(x)}" y="{_f(ty)}" font-size="{size}" font-weight="700" fill="{INK}" '
               f'text-anchor="{anchor}">{esc(t)}</text>')
        if sub:
            out += (f'<text x="{_f(x)}" y="{_f(ty + size * 0.6 * 1.7)}" font-size="{_f(size * 0.6)}" '
                    f'fill="{MUTED}" text-anchor="{anchor}">{esc(sub)}</text>')
        return f'<g id="heading">{out}</g>'

    def _caption_svg(self):
        if not self._caption:
            return ""
        text, num, size = self._caption
        vx, vy, vw, vh = self.viewbox
        bottom = getattr(self, "_content_bottom", None)
        y = (bottom + size * 1.8) if bottom is not None else (vy + vh - 40)
        lab = f'<tspan font-weight="700">Gambar {esc(num)}</tspan>  ' if num else ""
        return (f'<g id="caption"><text x="{_f(vx + vw / 2)}" y="{_f(y)}" font-size="{size}" fill="{INK}" '
                f'text-anchor="middle" xml:space="preserve">{lab}{esc(text)}</text></g>')

    def to_string(self):
        vx, vy, vw, vh = self.viewbox
        lab = "svg-title" + (" svg-desc" if self.desc else "")
        out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{_f(vx)} {_f(vy)} {_f(vw)} {_f(vh)}" '
               f'width="{round(vw)}" height="{round(vh)}" role="img" aria-labelledby="{lab}" '
               f'font-family="{esc(self.font)}">',
               f'<title id="svg-title">{esc(self.title or "Diagram")}</title>']
        if self.desc:
            out.append(f'<desc id="svg-desc">{esc(self.desc)}</desc>')
        defs = list(self._markers.values()) + self.defs
        if self.css:
            css = "\n".join(self.css)
            css += "\n@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}"
            defs.append(f"<style>\n{css}\n</style>")
        if defs:
            out.append("<defs>" + "".join(defs) + "</defs>")
        if self.bg:
            out.append(f'<rect x="{_f(vx)}" y="{_f(vy)}" width="{_f(vw)}" height="{_f(vh)}" fill="{self.bg}"/>')
        h = self._heading_svg()
        if h:
            out.append(h)
        cap = self._caption_svg()
        if cap:
            out.append(cap)
        for name in ("back", "edges", "nodes", "front"):
            if self.layers[name]:
                out.append(f'<g id="layer-{name}">' + "\n".join(self.layers[name]) + "</g>")
        out.append("</svg>")
        return symbol_fallback("\n".join(out))

    def save(self, path):
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(self.to_string())
        return path


def symbol_fallback(svg):
    """Bungkus simbol (panah, ⇒, ≤, ∞ …) di dalam teks dengan <tspan> berfont simbol,
    karena font cadangan serif (Caladea/Georgia) tidak memiliki semuanya.
    <title>, <desc>, <style> dan atribut tidak disentuh. Aman dipanggil berulang."""
    import re as _re
    ts = f'<tspan font-family="{esc(SYMBOL_FONT)}">'
    keep = _re.compile(r"(<(title|desc|style)\b.*?</\2>|<tspan font-family=\"[^\"]*Cambria Math[^>]*>.*?</tspan>|<[^>]+>)", _re.S)
    out, pos = [], 0
    for m in keep.finditer(svg):
        out.append(_re.sub(f"([{SYMBOLS}]+)", lambda k: ts + k.group(1) + "</tspan>", svg[pos:m.start()]))
        out.append(m.group(0))
        pos = m.end()
    out.append(_re.sub(f"([{SYMBOLS}]+)", lambda k: ts + k.group(1) + "</tspan>", svg[pos:]))
    return "".join(out)


# --------------------------------------------------------------------------- util jalur
def _bez(c, t):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = c
    u = 1 - t
    return (u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
            u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3)


def _clean(pts):
    out = []
    for p in pts:
        if out and abs(out[-1][0] - p[0]) < 0.5 and abs(out[-1][1] - p[1]) < 0.5:
            continue
        out.append(p)
    i = 1
    while i < len(out) - 1:
        (ax, ay), (bx, by), (cx, cy) = out[i - 1], out[i], out[i + 1]
        if abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) < 0.5:
            out.pop(i)
        else:
            i += 1
    return out


def _shorten(pts, s_end, s_start):
    pts = list(pts)
    if s_end and len(pts) >= 2:
        (ax, ay), (bx, by) = pts[-2], pts[-1]
        L = math.hypot(bx - ax, by - ay)
        s = min(s_end, L * 0.6)
        if L:
            pts[-1] = (bx - (bx - ax) / L * s, by - (by - ay) / L * s)
    if s_start and len(pts) >= 2:
        (ax, ay), (bx, by) = pts[0], pts[1]
        L = math.hypot(bx - ax, by - ay)
        s = min(s_start, L * 0.6)
        if L:
            pts[0] = (ax + (bx - ax) / L * s, ay + (by - ay) / L * s)
    return pts


def _round_path(pts, r=10):
    d = f"M{_f(pts[0][0])},{_f(pts[0][1])}"
    for i in range(1, len(pts) - 1):
        (ax, ay), (bx, by), (cx, cy) = pts[i - 1], pts[i], pts[i + 1]
        lin, lout = math.hypot(bx - ax, by - ay), math.hypot(cx - bx, cy - by)
        rr = min(r, lin / 2, lout / 2)
        if rr < 1:
            d += f" L{_f(bx)},{_f(by)}"
            continue
        u1 = ((bx - ax) / lin, (by - ay) / lin)
        u2 = ((cx - bx) / lout, (cy - by) / lout)
        d += (f" L{_f(bx - u1[0] * rr)},{_f(by - u1[1] * rr)}"
              f" Q{_f(bx)},{_f(by)} {_f(bx + u2[0] * rr)},{_f(by + u2[1] * rr)}")
    d += f" L{_f(pts[-1][0])},{_f(pts[-1][1])}"
    return d


def _point_at(pts, frac):
    segs = [math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)]
    total = sum(segs) or 1
    target = total * frac
    for i, L in enumerate(segs):
        if target <= L or i == len(segs) - 1:
            t = target / L if L else 0
            return (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t)
        target -= L
    return pts[-1]


def _as_item(n):
    return {"text": n} if isinstance(n, str) else dict(n)


# --------------------------------------------------------------------------- layout: pohon
def tree(c, root, x=0, y=0, direction="TB", level_gap=64, sibling_gap=24, max_width=190,
         sizes=(20, 17, 15), route="ortho", root_color="slate", colors=None, shape="round",
         edge_color=LINE, edge_width=2, root_node=None, arrow="none"):
    """Hierarki/bagan organisasi/pohon masalah.
    root = {"text": "...", "sub": opsional, "children": [...], opsional "color", "shape", "id"}
    (x, y) = pusat node akar. direction: TB (atas→bawah), BT (bawah→atas, mis. akar masalah),
    LR (kiri→kanan). Warna: akar solid; tiap cabang level-1 mendapat warna SERIES dan
    diwariskan ke keturunannya. root_node = Node yang sudah ada dipakai sebagai akar (tidak
    digambar ulang) — untuk pohon masalah: sebab ke bawah (TB) dan akibat ke atas (BT) dari
    satu masalah inti. arrow: none | end (panah ke anak) | start (panah ke induk).
    Mengembalikan dict {id atau teks: Node}."""
    ser = colors or SERIES
    vertical = direction in ("TB", "BT")
    sgn = -1 if direction == "BT" else 1

    def prep(n, depth, color, idx):
        n = _as_item(n)
        if depth == 1:
            color = n.get("color") or ser[idx % len(ser)]
        elif depth == 0:
            color = n.get("color") or root_color
        else:
            color = n.get("color") or color
        st = n.get("style") or ("solid" if depth == 0 else "soft" if depth == 1 else "outline")
        size = sizes[min(depth, len(sizes) - 1)]
        wt = 600 if depth <= 1 else 500
        shp = n.get("shape") or shape
        w, h = c.measure(n["text"], shp, size, wt, max_width, n.get("sub"))
        kids = [prep(ch, depth + 1, color, i) for i, ch in enumerate(n.get("children", []))]
        return {"d": n, "depth": depth, "color": color, "style": st, "size": size, "wt": wt,
                "shape": shp, "w": w, "h": h, "kids": kids}

    R = prep(root, 0, root_color, 0)
    if root_node is not None:
        R["w"], R["h"] = root_node.w, root_node.h
        x, y = root_node.cx, root_node.cy
    levels = {}

    def scan(n):
        dsz = n["h"] if vertical else n["w"]
        levels[n["depth"]] = max(levels.get(n["depth"], 0), dsz)
        for k in n["kids"]:
            scan(k)
    scan(R)

    def breadth(n):
        own = n["w"] if vertical else n["h"]
        if n["kids"]:
            kb = sum(breadth(k) for k in n["kids"]) + sibling_gap * (len(n["kids"]) - 1)
        else:
            kb = 0
        n["B"] = max(own, kb)
        return n["B"]
    breadth(R)

    lvl_pos = {0: 0.0}
    for dpt in range(1, max(levels) + 1):
        lvl_pos[dpt] = lvl_pos[dpt - 1] + levels[dpt - 1] / 2 + level_gap + levels[dpt] / 2

    out = {}

    def place(n, start):
        center = start + n["B"] / 2
        dp = lvl_pos[n["depth"]] * sgn
        cx, cy = (x + center - R["B"] / 2, y + dp) if vertical else (x + dp, y + center - R["B"] / 2)
        d = n["d"]
        if n["depth"] == 0 and root_node is not None:
            nd = root_node
        else:
            nd = c.node(cx, cy, d["text"], shape=n["shape"], color=n["color"], style=n["style"], size=n["size"],
                        weight=n["wt"], max_width=max_width, sub=d.get("sub"), id=d.get("id"))
        out[d.get("id") or d["text"]] = nd
        n["node"] = nd
        if n["kids"]:
            kb = sum(k["B"] for k in n["kids"]) + sibling_gap * (len(n["kids"]) - 1)
            s = center - kb / 2
            for k in n["kids"]:
                place(k, s)
                s += k["B"] + sibling_gap
    place(R, 0)

    def link(n):
        for k in n["kids"]:
            lv = n["depth"]
            m = (lvl_pos[lv] + levels[lv] / 2 + level_gap / 2) * sgn
            m = (y + m) if vertical else (x + m)
            if vertical:
                fs, ts = ("bottom", "top") if sgn > 0 else ("top", "bottom")
            else:
                fs, ts = "right", "left"
            c.edge(n["node"], k["node"], route=route, from_side=fs, to_side=ts, mid=m,
                   color=edge_color, width=edge_width, arrow=arrow)
            link(k)
    link(R)
    return out


# --------------------------------------------------------------------------- layout: mindmap
def mindmap(c, center, branches, cx=0, cy=0, gaps=(80, 46, 36), vgap=(28, 12, 8),
            sizes=(24, 18, 15, 14), max_width=(220, 190, 180, 170), colors=None, center_color="slate"):
    """Mindmap seimbang kiri–kanan (dibaca searah jarum jam dari kanan atas).
    center = teks; branches = [teks | {"text", "children": [...], "color"}].
    gaps[d] = jarak horizontal dari level d ke d+1; vgap[d] = jarak vertikal antar saudara."""
    ser = colors or SERIES
    C = c.node(cx, cy, center, shape="ellipse", style="solid", color=center_color, size=sizes[0],
               weight=700, max_width=max_width[0], pad=(22, 16))

    def prep(n, depth, color):
        n = _as_item(n)
        size = sizes[min(depth, len(sizes) - 1)]
        mw = max_width[min(depth, len(max_width) - 1)]
        shp = "round" if depth == 1 else "pill"
        wt = 600 if depth == 1 else 500
        w, h = c.measure(n["text"], shp, size, wt, mw, pad=(16, 9) if depth > 1 else (18, 12))
        kids = [prep(k, depth + 1, color) for k in n.get("children", [])]
        vg = vgap[min(depth, len(vgap) - 1)]
        kh = sum(k["H"] for k in kids) + vg * (len(kids) - 1) if kids else 0
        return {"d": n, "depth": depth, "color": color, "size": size, "mw": mw, "shape": shp, "wt": wt,
                "w": w, "h": h, "kids": kids, "H": max(h, kh), "vg": vg}

    B = [prep(b, 1, _as_item(b).get("color") or ser[i % len(ser)]) for i, b in enumerate(branches)]
    hs = [b["H"] for b in B]
    best, split = None, (len(B) + 1) // 2
    for s in range(1, len(B)):
        diff = abs(sum(hs[:s]) - sum(hs[s:]))
        if best is None or diff < best - 1e-6 or (abs(diff - best) < 1e-6 and abs(s - len(B) / 2) < abs(split - len(B) / 2)):
            best, split = diff, s
    if len(B) == 1:
        split = 1
    right, left = B[:split], list(reversed(B[split:]))
    out = {"center": C}

    def place(n, near_x, top, side):
        ncy = top + n["H"] / 2
        ncx = near_x + side * n["w"] / 2
        st = "soft" if n["depth"] == 1 else "outline"
        nd = c.node(ncx, ncy, n["d"]["text"], shape=n["shape"], color=n["color"], style=st, size=n["size"],
                    weight=n["wt"], max_width=n["mw"], pad=(16, 9) if n["depth"] > 1 else (18, 12),
                    id=n["d"].get("id"))
        out[n["d"].get("id") or n["d"]["text"]] = nd
        n["node"] = nd
        if n["kids"]:
            kh = sum(k["H"] for k in n["kids"]) + n["vg"] * (len(n["kids"]) - 1)
            t = ncy - kh / 2
            g = gaps[min(n["depth"], len(gaps) - 1)]
            for k in n["kids"]:
                place(k, ncx + side * (n["w"] / 2 + g), t, side)
                width = 3 if n["depth"] == 1 else 2
                c.edge(nd, k["node"], route="curve", from_side="right" if side > 0 else "left",
                       to_side="left" if side > 0 else "right", color=pal(n["color"])["base"],
                       width=width, arrow="none", curve=0.55)
                t += k["H"] + n["vg"]

    for side, group in ((1, right), (-1, left)):
        if not group:
            continue
        vg = vgap[0]
        total = sum(b["H"] for b in group) + vg * (len(group) - 1)
        t = cy - total / 2
        near = cx + side * (C.w / 2 + gaps[0])
        for b in group:
            place(b, near, t, side)
            p = C.toward(b["node"].cx, b["node"].cy)
            c.edge(p, b["node"], route="curve", from_side="right" if side > 0 else "left",
                   to_side="left" if side > 0 else "right", color=pal(b["color"])["base"], width=4,
                   arrow="none", curve=0.6)
            t += b["H"] + vg
    return out


# --------------------------------------------------------------------------- layout: fishbone
def fishbone(c, problem, categories, x=0, y=0, cause_width=200, cause_size=15, cat_size=17,
             head_size=19, slant=0.45, colors=None, head_color="coral"):
    """Diagram tulang ikan (Ishikawa). problem = akibat/masalah (kepala, di kanan).
    categories = {"Kategori": ["penyebab", ...], ...} (2–8 kategori; separuh atas, separuh bawah).
    (x, y) = sudut kiri atas area. Mengembalikan dict {"head": Node, kategori: Node}."""
    ser = colors or SERIES
    cats = list(categories.items())
    ntop = (len(cats) + 1) // 2
    top, bot = cats[:ntop], cats[ntop:]
    lh = LINE_HEIGHT * cause_size
    wrapped = {k: [wrap(s, cause_width - 14, cause_size, 400) for s in v] for k, v in cats}

    def need(k):
        return sum(len(ls) * lh + 16 for ls in wrapped[k]) + 24

    L = max([need(k) for k, _ in cats] + [120])
    spacing = cause_width + 44
    m = max(len(top), len(bot))
    lab_h = cat_size * LINE_HEIGHT * 2 + 20
    y_mid = y + lab_h + L
    ax0 = x + spacing + L * slant
    out = {}
    spine_x0 = x + 30
    head_x = ax0 + (m - 1) * spacing + 40
    hw, hh = c.measure(problem, "round", head_size, 700, 200, pad=(18, 14))
    head = c.node(head_x + hw / 2, y_mid, problem, shape="round", style="solid", color=head_color,
                  size=head_size, weight=700, max_width=200, pad=(18, 14))
    out["head"] = head
    c.edge((spine_x0, y_mid), head, from_side="right", to_side="left", color=INK, width=4)
    for row, sign in ((top, -1), (bot, 1)):
        for j, (cat, causes) in enumerate(row):
            ci = cats.index((cat, causes))
            col = ser[ci % len(ser)]
            ax = ax0 + j * spacing
            ex, ey = ax - L * slant, y_mid + sign * L
            c.add(f'<line x1="{_f(ax)}" y1="{_f(y_mid)}" x2="{_f(ex)}" y2="{_f(ey)}" stroke="{pal(col)["base"]}" '
                  f'stroke-width="3" stroke-linecap="round"/>', layer="edges", bbox=(ex, min(ey, y_mid), ax, max(ey, y_mid)))
            lw, lhh = c.measure(cat, "pill", cat_size, 700, spacing - 30, pad=(16, 8))
            out[cat] = c.node(ex, ey + sign * (lhh / 2 + 4), cat, shape="pill", style="solid", color=col,
                              size=cat_size, weight=700, max_width=spacing - 30, pad=(16, 8))
            cursor = (y_mid - L + 18) if sign < 0 else (y_mid + 22)
            for lines in wrapped[cat]:
                th = len(lines) * lh
                yl = cursor + th + 6
                rx = ax - abs(y_mid - yl) * slant
                # sisi teks terdekat ke rusuk: tepi atas teks (rusuk atas) atau garis (rusuk bawah)
                y_near = (yl - 5 - th) if sign < 0 else yl
                tx = ax - abs(y_mid - y_near) * slant - 12
                c.add(f'<line x1="{_f(rx)}" y1="{_f(yl)}" x2="{_f(rx - cause_width)}" y2="{_f(yl)}" '
                      f'stroke="#CBD5E1" stroke-width="1.5"/>', layer="edges")
                c.add(_text_svg(lines, tx, yl - 5 - th / 2 + 0.1 * cause_size, cause_size, 400, INK, "end"),
                      bbox=(rx - cause_width, yl - th - 6, rx, yl))
                cursor = yl + 10
    return out


# --------------------------------------------------------------------------- layout: siklus
def cycle(c, items, cx=0, cy=0, r=220, shape="round", size=17, max_width=170, start_angle=-90,
          clockwise=True, colors=None, style="soft", center=None, center_size=22, arrow_color=LINE,
          arrow_width=3, gap=10):
    """Siklus n tahap pada lingkaran dengan panah melengkung antar-tahap.
    items = [teks | {"text", "sub", "color"}]; center = teks di tengah (opsional).
    Mengembalikan daftar Node sesuai urutan."""
    ser = colors or SERIES
    n = len(items)
    nodes = []
    its = [_as_item(i) for i in items]
    if shape == "circle":
        dia = max(c.measure(i["text"], "circle", size, 600, max_width, i.get("sub"))[0] for i in its)
    for k, it in enumerate(its):
        ang = math.radians(start_angle + (360 / n) * k * (1 if clockwise else -1))
        px, py = cx + r * math.cos(ang), cy + r * math.sin(ang)
        kw = {"w": dia, "h": dia} if shape == "circle" else {}
        nodes.append(c.node(px, py, it["text"], shape=shape, color=it.get("color") or ser[k % len(ser)],
                            style=it.get("style", style), size=size, max_width=max_width, sub=it.get("sub"),
                            id=it.get("id"), **kw))
    if center:
        c.text(cx, cy, center, size=center_size, weight=700, color=INK, max_width=r * 1.1)
    sgn = 1 if clockwise else -1
    for k in range(n):
        A, B = nodes[k], nodes[(k + 1) % n]
        a0 = math.atan2(A.cy - cy, A.cx - cx)
        a1 = math.atan2(B.cy - cy, B.cx - cx)
        span = (a1 - a0) % (2 * math.pi) if sgn > 0 else (a0 - a1) % (2 * math.pi)
        steps = 400
        t0 = t1 = None
        for s in range(steps + 1):
            a = a0 + sgn * span * s / steps
            p = (cx + r * math.cos(a), cy + r * math.sin(a))
            if t0 is None and not A.contains(*p):
                t0 = a
            if t0 is not None and B.contains(*p):
                t1 = a0 + sgn * span * (s - 1) / steps
                break
        if t0 is None or t1 is None:
            continue
        dg = gap / r
        t0 += sgn * dg
        t1 -= sgn * (dg + (2.5 * arrow_width + 2) / r)
        if (t1 - t0) * sgn <= 0.02:
            continue
        p0 = (cx + r * math.cos(t0), cy + r * math.sin(t0))
        p1 = (cx + r * math.cos(t1), cy + r * math.sin(t1))
        large = 1 if abs(t1 - t0) > math.pi else 0
        sweep = 1 if sgn > 0 else 0
        eid = c.uid("e")
        c.add(f'<g id="{eid}"><path class="ln" d="M{_f(p0[0])},{_f(p0[1])} A{_f(r)},{_f(r)} 0 {large} {sweep} '
              f'{_f(p1[0])},{_f(p1[1])}" fill="none" stroke="{arrow_color}" stroke-width="{arrow_width}" '
              f'stroke-linecap="round" marker-end="url(#{c.marker(arrow_color)})"/></g>', layer="edges")
        A.out_edge = eid
    return nodes


# --------------------------------------------------------------------------- layout: timeline
def timeline(c, events, x0=0, x1=1100, y=0, size=15, date_size=18, colors=None, alternate=True,
             stem=46, max_width=None):
    """Garis waktu horizontal. events = [{"date": "1908", "text": "..."} | ("1908", "...")].
    alternate=True: label berselang atas/bawah (muat lebih banyak teks).
    Mengembalikan daftar id grup per peristiwa (berguna untuk reveal)."""
    ser = colors or SERIES
    n = len(events)
    sp = (x1 - x0) / n
    mw = max_width or (sp * (1.75 if alternate else 0.92) - 12)
    c.edge((x0, y), (x1 + 20, y), color="#94A3B8", width=4)
    ids = []
    for i, ev in enumerate(events):
        if isinstance(ev, (tuple, list)):
            ev = {"date": ev[0], "text": ev[1]}
        col = pal(ev.get("color") or ser[i % len(ser)])
        xi = x0 + sp * (i + 0.5)
        side = -1 if (i % 2 == 0 or not alternate) else 1
        lines = wrap(ev.get("text", ""), mw, size, 400)
        bh = date_size * 1.35 + len(lines) * LINE_HEIGHT * size
        gid = ev.get("id") or c.uid("t")
        parts = [f'<g id="{gid}">',
                 f'<line x1="{_f(xi)}" y1="{_f(y)}" x2="{_f(xi)}" y2="{_f(y + side * stem)}" stroke="{col["base"]}" stroke-width="2"/>',
                 f'<circle cx="{_f(xi)}" cy="{_f(y)}" r="10" fill="{col["base"]}" stroke="#FFFFFF" stroke-width="3"/>']
        top = y + side * stem - (bh if side < 0 else 0) + (-6 if side < 0 else 6)
        parts.append(_text_svg([str(ev.get("date", ""))], xi, top + date_size * 0.6, date_size, 700, col["ink"]))
        if lines:
            parts.append(_text_svg(lines, xi, top + date_size * 1.35 + len(lines) * LINE_HEIGHT * size / 2, size, 400, INK))
        parts.append("</g>")
        bw = max(_block_w(lines, size, 400), text_width(str(ev.get("date", "")), date_size, 700))
        c.add("".join(parts), layer="nodes", bbox=(xi - bw / 2, min(top, y - 12), xi + bw / 2, max(top + bh, y + 12)))
        ids.append(gid)
    return ids


# --------------------------------------------------------------------------- layout: piramida
def pyramid(c, levels, cx=0, top=0, base_width=760, height=460, gap=6, size=18, colors=None,
            funnel=False, neck=0.28, style="solid", min_size=13):
    """Piramida (puncak di atas) atau corong (funnel=True, lebar di atas).
    levels = daftar dari ATAS ke BAWAH: [teks | {"text", "sub", "color"}].
    Teks yang tidak muat diperkecil sampai min_size; bila tetap tidak muat (biasanya puncak
    segitiga), label dipindah ke samping dengan garis penunjuk. Mengembalikan daftar id grup."""
    ser = colors or SERIES
    n = len(levels)
    lh = (height - gap * (n - 1)) / n

    def W(yy):
        t = min(1.0, max(0.0, (yy - top) / height))
        if funnel:
            return base_width * (1 - (1 - neck) * t)
        return base_width * t

    ids = []
    for i, lv in enumerate(levels):
        lv = _as_item(lv)
        p = pal(lv.get("color") or ser[i % len(ser)])
        yt = top + i * (lh + gap)
        yb = yt + lh
        wt, wb = W(yt), W(yb)
        pts = [(cx - wt / 2, yt), (cx + wt / 2, yt), (cx + wb / 2, yb), (cx - wb / 2, yb)]
        fill, tc = (p["solid"], "#FFFFFF") if style == "solid" else (p["tint"], p["ink"])
        stroke = "none" if style == "solid" else p["base"]
        gid = lv.get("id") or c.uid("p")
        tri = (not funnel) and i == 0
        tcy = yt + lh * (0.66 if tri else 0.5)
        fs = size
        outside = False
        while True:
            ss = fs * 0.78
            words_w = max(text_width(w, fs, 700) for w in lv["text"].split())
            # lebar tersedia = lebar bentuk di tepi teks yang paling sempit
            est_h = fs * 1.3 + (ss * 1.3 if lv.get("sub") else 0)
            edge_y = tcy - est_h / 2 if not funnel else tcy + est_h / 2
            avail = W(edge_y) * 0.9 - 14
            lines = wrap(lv["text"], avail, fs, 700)
            sub = wrap(lv["sub"], avail, ss, 400) if lv.get("sub") else []
            fits = words_w <= avail and _block_w(sub, ss, 400) <= avail + 1
            if fits:
                break
            if fs * 0.92 < min_size:
                outside = True
                fs = size
                ss = fs * 0.78
                lines = wrap(lv["text"], 220, fs, 700)
                sub = wrap(lv["sub"], 220, ss, 400) if lv.get("sub") else []
                break
            fs *= 0.92
        th = len(lines) * LINE_HEIGHT * fs + (4 + len(sub) * LINE_HEIGHT * ss if sub else 0)
        parts = [f'<g id="{gid}"><polygon points="{" ".join(f"{_f(a)},{_f(b)}" for a, b in pts)}" fill="{fill}" '
                 f'stroke="{stroke}" stroke-width="2" stroke-linejoin="round"/>']
        if outside:
            ly = (yt + yb) / 2 + (lh * 0.15 if tri else 0)
            px = cx + W(ly) / 2 - 6
            tx = cx + max(wt, wb) / 2 + 48
            parts.append(f'<path d="M{_f(px)},{_f(ly)} L{_f(tx - 8)},{_f(ly)}" stroke="{LINE}" stroke-width="1.5"/>'
                         f'<circle cx="{_f(px)}" cy="{_f(ly)}" r="3.5" fill="{LINE}"/>')
            t0 = ly - th / 2
            parts.append(_text_svg(lines, tx, t0 + len(lines) * LINE_HEIGHT * fs / 2, fs, 700, p["ink"], "start"))
            if sub:
                parts.append(_text_svg(sub, tx, t0 + len(lines) * LINE_HEIGHT * fs + 4 + len(sub) * LINE_HEIGHT * ss / 2,
                                       ss, 400, MUTED, "start"))
            bw = max(_block_w(lines, fs, 700), _block_w(sub, ss, 400))
            c._bb(tx, t0, tx + bw, t0 + th)
        else:
            t0 = tcy - th / 2
            parts.append(_text_svg(lines, cx, t0 + len(lines) * LINE_HEIGHT * fs / 2, fs, 700, tc))
            if sub:
                parts.append(_text_svg(sub, cx, t0 + len(lines) * LINE_HEIGHT * fs + 4 + len(sub) * LINE_HEIGHT * ss / 2,
                                       ss, 400, tc))
        parts.append("</g>")
        c.add("".join(parts), layer="nodes", bbox=(cx - max(wt, wb) / 2, yt, cx + max(wt, wb) / 2, yb))
        ids.append(gid)
    return ids


# --------------------------------------------------------------------------- demo
if __name__ == "__main__":
    c = Canvas(title="Demo svgkit", desc="Contoh flowchart kecil")
    g = Grid(0, 0, 280, 120)
    a = c.node(*g(0, 0), "Mulai", shape="pill", color="green", style="solid")
    b = c.node(*g(0, 1), "Kerjakan asesmen awal", color="blue")
    d = c.node(*g(0, 2), "Nilai ≥ KKTP?", shape="diamond", color="amber")
    e = c.node(*g(1, 2), "Remedial terarah", color="coral")
    f = c.node(*g(0, 3), "Lanjut materi baru", color="teal")
    c.edge(a, b)
    c.edge(b, d)
    c.edge(d, f, label="Ya")
    c.edge(d, e, label="Tidak")
    c.edge(e, b, route="ortho", from_side="top", to_side="right")
    c.heading("Demo svgkit", "flowchart otomatis")
    c.fit(aspect=4 / 3)
    print(c.save("svgkit_demo.svg"))
