"""Isi mata pelajaran Bahasa Indonesia, dipakai oleh buat.py di sini dan di ../tka-sd."""
import bank_informasi, bank_sastra, bank_bahasa

CFG = {"mapel": "Bahasa Indonesia", "kunci": "tka-bindo-sd.v1", "kelas": False, "berkas": "bindo", "bacaan": True,
       "judul": "Latihan TKA Bahasa Indonesia SD", "merek": "Latihan TKA <b>Bahasa Indonesia SD</b>", "logo": "📖",
       "sapaan": "Siap berlatih Bahasa Indonesia? 📖"}


def mapel():
    teks = bank_informasi.BACAAN + bank_sastra.BACAAN
    soal = [q for b in teks for q in b["soal"]] + bank_bahasa.LEPAS
    return CFG, [(f"bin-{n:03d}", 0, q) for n, q in enumerate(soal, 1)], teks
