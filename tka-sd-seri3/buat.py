#!/usr/bin/env python3
"""Rakit tka-sd-seri3/index.html: Seri 3 (soal baru), fitur sama dengan versi 1 di ../tka-sd."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT)] + [str(ROOT.parent / d) for d in ("tka-matematika/src", "tka-ipa", "tka-bindo")]
import build as mesin  # noqa: E402
import s3_mtk, s3_bindo, s3_ipa  # noqa: E402


def cfg(mapel, kunci, berkas, logo, **lain):
    return {"mapel": mapel, "kunci": f"tka-seri3-{kunci}.v1", "kelas": False, "berkas": f"seri3-{berkas}",
            "judul": "", "merek": "", "logo": logo, "sapaan": "", **lain}


def bernomor(awalan, soal):
    return [(f"s3{awalan}-{n:03d}", 0, q) for n, q in enumerate(soal, 1)]


teks = s3_bindo.BACAAN
semua = [
    (cfg("Matematika", "mtk", "mtk", "∑"), bernomor("m", s3_mtk.SOAL), ()),
    (cfg("Bahasa Indonesia", "bindo", "bindo", "📖", bacaan=True),
     bernomor("b", [q for b in teks for q in b["soal"]] + s3_bindo.LEPAS), teks),
    (cfg("IPA", "ipa", "ipa", "🔬"), bernomor("i", s3_ipa.SOAL), ()),
]
mesin.jaga_id(semua, ROOT / "id_soal.json")
mesin.rakit_banyak(
    semua,
    {"judul": "Latihan TKA SD Seri 3", "merek": 'Latihan <b>TKA SD</b> <span class="versi">Seri 3</span>', "logo": "🎓",
     "kunci": "tka-seri3.v1", "seri": "Seri 3"},
    ROOT / "index.html")
