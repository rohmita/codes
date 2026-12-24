"""Isi mata pelajaran IPA, dipakai oleh buat.py di sini dan di ../tka-sd."""
import bank_hayati, bank_fisik

CFG = {"mapel": "IPA", "kunci": "tka-ipa-sd.v1", "kelas": False, "berkas": "ipa",
       "judul": "Latihan IPA SD", "merek": "Latihan <b>IPA SD</b>", "logo": "🔬",
       "sapaan": "Siap berlatih IPA? 🔬"}


def mapel():
    soal = bank_hayati.SOAL + bank_fisik.SOAL
    return CFG, [(f"ipa-{n:03d}", 0, q) for n, q in enumerate(soal, 1)], ()
