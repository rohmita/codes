#!/usr/bin/env python3
"""Rakit tka-sd-seri5/index.html: Seri 5 (soal baru), fitur sama dengan versi 1 di ../tka-sd."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT)] + [str(ROOT.parent / d) for d in ("tka-matematika/src", "tka-ipa", "tka-bindo")]
import build as mesin  # noqa: E402
import s5_mtk, s5_bindo, s5_ipa  # noqa: E402


def cfg(mapel, kunci, berkas, logo, **lain):
    return {"mapel": mapel, "kunci": f"tka-seri5-{kunci}.v1", "kelas": False, "berkas": f"seri5-{berkas}",
            "judul": "", "merek": "", "logo": logo, "sapaan": "", **lain}


def bernomor(awalan, soal):
    return [(f"s5{awalan}-{n:03d}", 0, q) for n, q in enumerate(soal, 1)]


teks = s5_bindo.BACAAN
semua = [
    (cfg("Matematika", "mtk", "mtk", "∑"), bernomor("m", s5_mtk.SOAL), ()),
    (cfg("Bahasa Indonesia", "bindo", "bindo", "📖", bacaan=True),
     bernomor("b", [q for b in teks for q in b["soal"]] + s5_bindo.LEPAS), teks),
    (cfg("IPA", "ipa", "ipa", "🔬"), bernomor("i", s5_ipa.SOAL), ()),
]
mesin.jaga_id(semua, ROOT / "id_soal.json")
mesin.rakit_banyak(
    semua,
    {"judul": "Latihan TKA SD Seri 5", "merek": 'Latihan <b>TKA SD</b> <span class="versi">Seri 5</span>', "logo": "🎓",
     "kunci": "tka-seri5.v1", "seri": "Seri 5"},
    ROOT / "index.html")
