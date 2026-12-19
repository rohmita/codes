import sys; sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parents[2] / "scripts"))
from svgkit import *

c = Canvas(title="Fishbone penyebab rendahnya minat baca siswa SMP",
           desc="Diagram tulang ikan: enam kategori penyebab (Siswa, Guru, Pembelajaran, Sarana, Keluarga, "
                "Lingkungan sekolah) yang bermuara pada rendahnya minat baca siswa SMP.")
fishbone(c, "Rendahnya minat baca siswa SMP", {
    "Siswa": ["Lebih tertarik gawai dan media sosial", "Kosakata dan pemahaman terbatas",
              "Belum merasakan manfaat membaca"],
    "Guru": ["Jarang menjadi teladan membaca", "Tugas membaca kurang menantang"],
    "Pembelajaran": ["Membaca hanya untuk mengerjakan soal", "Minim diskusi isi bacaan",
                     "Pilihan bacaan tidak diberikan"],
    "Sarana": ["Koleksi buku kurang sesuai remaja", "Perpustakaan kurang nyaman",
               "Akses bacaan digital terbatas"],
    "Keluarga": ["Orang tua jarang membaca", "Tidak ada buku di rumah"],
    "Lingkungan sekolah": ["Gerakan literasi belum rutin", "Minim apresiasi bagi pembaca"],
}, cause_width=210)
c.heading("Mengapa Minat Baca Siswa SMP Rendah?", "Analisis akar masalah dengan diagram tulang ikan")
c.fit(aspect=16/9)
c.save("fishbone-minat-baca.svg")
