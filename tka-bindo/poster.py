"""Poster sederhana (SVG)."""
from gambar import _svg, _t, _r


def poster(judul, baris, penutup, w=460):
    h = 130 + 36 * len(baris)
    s = _r(6, 6, w - 12, h - 12, "#eff6ff", "#1d4ed8", 4) + _r(6, 6, w - 12, 58, "#1d4ed8", "#1d4ed8")
    s += _t(w / 2, 45, judul, size=28, weight=700, fill="#ffffff")
    for i, b in enumerate(baris):
        s += _t(30, 100 + i * 36, b, "start", 18)
    s += _t(w / 2, h - 24, penutup, size=18, weight=700, fill="#1d4ed8")
    return _svg(w, h, s, f"Poster berjudul {judul} " + " ".join(baris) + " " + penutup)
