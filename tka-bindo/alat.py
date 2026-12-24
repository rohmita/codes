"""Penulisan soal Bahasa Indonesia: p (pilihan ganda, opsi pertama = kunci), m (pilihan ganda
kompleks), t (benar/salah), dan bacaan (teks yang dipakai beberapa soal)."""
from dsl import pg, mc, bs

KEBAHASAAN = "Kebahasaan"


def p(level, soal, opsi, bahas, hit=None):
    return pg(KEBAHASAAN, level, soal, opsi, bahas, hit=hit)


def m(level, soal, benar, salah, bahas):
    return mc(KEBAHASAAN, level, soal, benar, salah, bahas)


def t(level, soal, pernyataan, bahas):
    return bs(KEBAHASAAN, level, soal, pernyataan, bahas)


def bacaan(id, jenis, judul, isi, soal, img=None, tabel=None):
    for q in soal:
        q["topik"], q["bacaan"] = jenis, id
    assert sum(q["level"] == "L" for q in soal) == 2 and len(soal) == 5, f"bacaan {id}: harus 2 LOTS + 3 HOTS"
    return dict(id=id, judul=judul, isi=isi, soal=soal, img=img, tabel=tabel)
