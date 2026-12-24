#!/usr/bin/env python3
"""Rakit tka-bindo/index.html memakai mesin aplikasi di ../tka-matematika/src."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT), str(ROOT.parent / "tka-matematika" / "src"), str(ROOT.parent / "tka-ipa")]
import build as mesin  # noqa: E402
from mapel_bindo import mapel  # noqa: E402

cfg, daftar, bacaan = mapel()
mesin.rakit(daftar, cfg, ROOT / "index.html", bacaan=bacaan)
