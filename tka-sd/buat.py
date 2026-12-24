#!/usr/bin/env python3
"""Rakit tka-sd/index.html: Matematika, IPA, dan Bahasa Indonesia dalam satu aplikasi."""
import hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT.parent / d) for d in ("tka-matematika/src", "tka-ipa", "tka-bindo")]
import build as mesin  # noqa: E402
from mapel_ipa import mapel as ipa  # noqa: E402
from mapel_bindo import mapel as bindo  # noqa: E402



def jaga_id(daftar_mapel):
    """Riwayat dan tanda di localStorage menempel pada ID soal. Tolak build bila sebuah soal
    berpindah ID (akibat sisip, hapus, atau urut ulang). Mengubah isi soal di tempatnya boleh."""
    catatan = ROOT / "id_soal.json"
    lama = json.loads(catatan.read_text()) if catatan.exists() else {}
    baru = {tag: hashlib.sha1(json.dumps(q, sort_keys=True, default=str).encode()).hexdigest()[:12]
            for _, daftar, _ in daftar_mapel for tag, _, q in daftar}
    di = {h: tag for tag, h in baru.items()}
    pindah = [f"{tag} -> {di[h]}" for tag, h in lama.items() if h in di and baru.get(tag) != h]
    if pindah:
        sys.exit(f"{len(pindah)} soal berpindah ID, contoh: {', '.join(pindah[:3])}. Taruh soal baru di akhir daftar.")
    catatan.write_text(json.dumps({**lama, **baru}, indent=0, sort_keys=True) + "\n")


cfg_mtk, soal_mtk, _ = mesin.mapel()
semua = [({**cfg_mtk, "kelas": False, "berkas": "mtk"}, soal_mtk, ()), bindo(), ipa()]
jaga_id(semua)
mesin.rakit_banyak(
    semua,
    {"judul": "Latihan TKA SD (versi 1)", "merek": 'Latihan <b>TKA SD</b> <span class="versi">Versi 1</span>', "logo": "🎓"},
    ROOT / "index.html")
