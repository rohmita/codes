#!/usr/bin/env python3
"""Rakit tka-bindo/index.html memakai mesin aplikasi di ../tka-matematika/src."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT), str(ROOT.parent / "tka-matematika" / "src"), str(ROOT.parent / "tka-ipa")]
import build as mesin  # noqa: E402
import bank_informasi, bank_sastra, bank_bahasa  # noqa: E402

teks = bank_informasi.BACAAN + bank_sastra.BACAAN
soal = [q for b in teks for q in b["soal"]] + bank_bahasa.LEPAS
mesin.rakit([(f"bin-{n:03d}", 0, q) for n, q in enumerate(soal, 1)],
            {"mapel": "Bahasa Indonesia", "kunci": "tka-bindo-sd.v1", "kelas": False, "berkas": "bindo", "bacaan": True,
             "judul": "Latihan TKA Bahasa Indonesia SD", "merek": "Latihan TKA <b>Bahasa Indonesia SD</b>", "logo": "📖",
             "sapaan": "Siap berlatih Bahasa Indonesia? 📖"}, ROOT / "index.html", bacaan=teks)
