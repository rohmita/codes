#!/usr/bin/env python3
"""Rakit tka-sd-seri4/index.html: Seri 4 (soal baru), fitur sama dengan versi 1 di ../tka-sd."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT)] + [str(ROOT.parent / d) for d in ("tka-matematika/src", "tka-ipa", "tka-bindo")]
import build as mesin  # noqa: E402
import s4_mtk, s4_bindo, s4_ipa  # noqa: E402


def cfg(mapel, kunci, berkas, logo, **lain):
    return {"mapel": mapel, "kunci": f"tka-seri4-{kunci}.v1", "kelas": False, "berkas": f"seri4-{berkas}",
            "judul": "", "merek": "", "logo": logo, "sapaan": "", **lain}


def bernomor(awalan, soal):
    return [(f"s4{awalan}-{n:03d}", 0, q) for n, q in enumerate(soal, 1)]


teks = s4_bindo.BACAAN
semua = [
    (cfg("Matematika", "mtk", "mtk", "∑"), bernomor("m", s4_mtk.SOAL), ()),
    (cfg("Bahasa Indonesia", "bindo", "bindo", "📖", bacaan=True),
     bernomor("b", [q for b in teks for q in b["soal"]] + s4_bindo.LEPAS), teks),
    (cfg("IPA", "ipa", "ipa", "🔬"), bernomor("i", s4_ipa.SOAL), ()),
]
mesin.jaga_id(semua, ROOT / "id_soal.json")
mesin.rakit_banyak(
    semua,
    {"judul": "Latihan TKA SD Seri 4", "merek": 'Latihan <b>TKA SD</b> <span class="versi">Seri 4</span>', "logo": "🎓",
     "kunci": "tka-seri4.v1", "seri": "Seri 4"},
    ROOT / "index.html")
