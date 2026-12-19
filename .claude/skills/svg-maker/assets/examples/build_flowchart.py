import sys; sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parents[2] / "scripts"))
from svgkit import *

c = Canvas(title="Alur asesmen diagnostik awal semester",
           desc="Flowchart: guru menyiapkan asesmen, siswa mengerjakan, guru menganalisis hasil. Jika siswa "
                "belum siap, ikut pembelajaran terdiferensiasi atau remedial lalu dicek ulang; jika sudah siap, "
                "lanjut ke pembelajaran inti.")
g = Grid(x0=0, y0=0, col=330, row=128)
mulai   = c.node(*g(0, 0), "Mulai", shape="pill", color="green", style="solid")
siapkan = c.node(*g(0, 1), "Guru menyiapkan asesmen diagnostik", color="blue", max_width=250)
kerja   = c.node(*g(0, 2), "Siswa mengerjakan asesmen", color="blue", max_width=250)
analisis= c.node(0, g(0, 3)[1], "Guru menganalisis hasil", color="blue", max_width=250)
siap    = c.node(0, g(0, 4)[1] + 22, "Siswa sudah siap?", shape="diamond", color="amber")
remed   = c.node(g(1, 0)[0], siap.cy, "Pembelajaran terdiferensiasi / remedial", color="coral", max_width=230)
inti    = c.node(0, siap.cy + 150, "Lanjut ke pembelajaran inti", color="teal", max_width=250)
selesai = c.node(0, inti.cy + 118, "Selesai", shape="pill", color="green", style="solid")

e1 = c.edge(mulai, siapkan)
e2 = c.edge(siapkan, kerja)
e3 = c.edge(kerja, analisis)
e4 = c.edge(analisis, siap)
tidak = c.edge(siap, remed, label="Tidak")
ulang = c.edge(remed, kerja, route="ortho", from_side="top", to_side="right", label="cek ulang")
ya = c.edge(siap, inti, label="Ya")
e5 = c.edge(inti, selesai)

c.reveal([mulai, [e1, siapkan], [e2, kerja], [e3, analisis], [e4, siap],
          [tidak, remed], ulang, [ya, inti], [e5, selesai]],
         start=0.4, step=0.8, fade=0.5, hold=3.0, effect="rise")
c.heading("Alur Asesmen Diagnostik Awal Semester")
c.fit(aspect=4/3)
c.save("flowchart-asesmen-diagnostik.svg")
