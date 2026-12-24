#!/usr/bin/env python3
"""Rakit tka-ipa/index.html memakai mesin aplikasi di ../tka-matematika/src."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT), str(ROOT.parent / "tka-matematika" / "src")]
import build as mesin  # noqa: E402
from mapel_ipa import mapel  # noqa: E402

cfg, daftar, _ = mapel()
mesin.rakit(daftar, cfg, ROOT / "index.html")
