#!/usr/bin/env python3
"""Rakit tka-ipa/index.html memakai mesin aplikasi di ../tka-matematika/src."""
import random, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT), str(ROOT.parent / "tka-matematika" / "src")]
import build as mesin  # noqa: E402
import bank_hayati, bank_fisik  # noqa: E402

soal = bank_hayati.SOAL + bank_fisik.SOAL
mesin.rakit([(f"ipa-{n:03d}", 0, q) for n, q in enumerate(soal, 1)],
            {"mapel": "IPA", "kunci": "tka-ipa-sd.v1", "kelas": False, "berkas": "ipa",
             "judul": "Latihan IPA SD", "merek": "Latihan <b>IPA SD</b>", "logo": "🔬",
             "sapaan": "Siap berlatih IPA? 🔬"}, ROOT / "index.html")
