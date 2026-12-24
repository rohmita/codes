#!/usr/bin/env python3
"""Rakit tka-sd/index.html: Matematika, IPA, dan Bahasa Indonesia dalam satu aplikasi."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT.parent / d) for d in ("tka-matematika/src", "tka-ipa", "tka-bindo")]
import build as mesin  # noqa: E402
from mapel_ipa import mapel as ipa  # noqa: E402
from mapel_bindo import mapel as bindo  # noqa: E402



cfg_mtk, soal_mtk, _ = mesin.mapel()
semua = [({**cfg_mtk, "kelas": False, "berkas": "mtk"}, soal_mtk, ()), bindo(), ipa()]
mesin.jaga_id(semua, ROOT / "id_soal.json")
mesin.rakit_banyak(
    semua,
    {"judul": "Latihan TKA SD (versi 1)", "merek": 'Latihan <b>TKA SD</b> <span class="versi">Versi 1</span>', "logo": "🎓"},
    ROOT / "index.html")
