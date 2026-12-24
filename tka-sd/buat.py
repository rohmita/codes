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
mesin.rakit_banyak(
    [({**cfg_mtk, "berkas": "mtk"}, soal_mtk, ()), bindo(), ipa()],
    {"judul": "Latihan TKA SD", "merek": "Latihan <b>TKA SD</b>", "logo": "🎓"},
    ROOT / "index.html")
