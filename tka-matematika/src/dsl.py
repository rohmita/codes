"""Cara menulis soal.

pg(topik, level, soal, [kunci, pengecoh...], bahas, hit=..)   pilihan ganda, opsi pertama = kunci
mc(topik, level, soal, [benar..], [salah..], bahas, hit=..)   pilihan ganda kompleks (MCMA)
bs(topik, level, soal, [(pernyataan, True/False)..], bahas, hit=..)   benar/salah

level: "L" = LOTS, "H" = HOTS.
hit = jawaban yang dihitung ulang dari data soal; build.py menolak soal bila hasilnya
tidak cocok dengan kunci. Teks di antara $...$ dirender sebagai gambar rumus LaTeX.
"""
from fractions import Fraction as F
from math import gcd, lcm

BIL, ALJ, GEO, UKUR, DATA = "Bilangan", "Aljabar & Pola", "Geometri", "Pengukuran", "Data & Peluang"


def pg(topik, level, soal, opsi, bahas, hit=None, img=None, tabel=None):
    return dict(tipe="pg", topik=topik, level=level, soal=soal, opsi=list(opsi), bahas=bahas, hit=hit, img=img, tabel=tabel)


def mc(topik, level, soal, benar, salah, bahas, hit=None, img=None, tabel=None):
    return dict(tipe="mc", topik=topik, level=level, soal=soal, benar=list(benar), salah=list(salah), bahas=bahas, hit=hit, img=img, tabel=tabel)


def bs(topik, level, soal, pernyataan, bahas, hit=None, img=None, tabel=None):
    return dict(tipe="bs", topik=topik, level=level, soal=soal, pernyataan=list(pernyataan), bahas=bahas, hit=hit, img=img, tabel=tabel)


def primes(n):
    return [p for p in range(2, n + 1) if all(p % d for d in range(2, int(p ** .5) + 1))]


def faktor(n):
    return [d for d in range(1, n + 1) if n % d == 0]
