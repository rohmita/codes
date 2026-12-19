# Resep diagram

Anatomi, aturan tata letak, dan kode awal untuk tiap jenis diagram. Semua contoh Python
mengandaikan:

```text
import sys; sys.path.insert(0, "<folder skill>/scripts")
from svgkit import *
```

Daftar isi
1. Hierarki / bagan organisasi
2. Pohon masalah & pohon tujuan
3. Flowchart
4. Diagram blok (sistem)
5. Swimlane
6. Mindmap
7. Peta konsep
8. Fishbone (Ishikawa)
9. Siklus
10. Timeline (horizontal & vertikal)
11. Proses bertahap (chevron)
12. Venn
13. Matriks 2×2, SWOT, kuadran
14. Piramida & corong
15. Pengatur grafis kelas: T-chart, Frayer, KWL
16. Ilustrasi sains berlabel
17. Diagram fisika: gaya, rangkaian, cahaya, gelombang
18. Grafik & bangun matematika

---

## 1. Hierarki / bagan organisasi

**Anatomi:** akar (solid, paling atas) → level 1 (warna per cabang) → level 2+ (outline warna cabang). Garis siku "bus" dari bawah induk ke atas anak.

**Aturan:** maksimal 3–4 level dan ±15 node per gambar; nama panjang dibungkus (`max_width=160`). Pohon yang terlalu lebar (> 6 anak di satu level) → `direction="LR"` atau pecah per cabang. Jabatan di `text`, nama orang di `sub`.

```python
c = Canvas(title="Struktur organisasi", desc="Kepala sekolah membawahi dua wakil dan TU")
tree(c, {"text": "Kepala Sekolah", "sub": "Dra. Siti Aminah", "children": [
    {"text": "Wakasek Kurikulum", "children": ["Guru Kelas", "Tim Asesmen"]},
    {"text": "Wakasek Kesiswaan", "children": ["Pembina OSIS", "Guru BK"]},
    {"text": "Kepala TU", "children": ["Bendahara"]},
]}, max_width=170)
c.heading("Struktur Organisasi Sekolah")
c.fit(aspect=16/9); c.save("organisasi.svg")
```

## 2. Pohon masalah & pohon tujuan

**Anatomi:** masalah inti di tengah (solid merah); **penyebab** tumbuh ke bawah sebagai akar, **akibat** tumbuh ke atas sebagai cabang. Pohon tujuan = kalimat positif dari pohon masalah (penyebab → cara, akibat → dampak).

**Aturan:** tiap kotak satu kalimat pendek; panah menunjuk dari sebab ke akibat (ke atas). Gunakan `root_node` agar masalah inti hanya digambar sekali.

```python
c = Canvas(title="Pohon masalah", desc="Sebab dan akibat rendahnya kemampuan numerasi")
inti = c.node(0, 0, "Kemampuan numerasi siswa rendah", style="solid", color="coral", size=20, max_width=260)
tree(c, {"text": "", "children": ["Konsep dasar belum kuat", "Soal kontekstual jarang dilatih",
                                  "Media belajar terbatas"]},
     direction="TB", root_node=inti, arrow="start", colors=["slate"])        # penyebab (bawah)
tree(c, {"text": "", "children": ["Nilai asesmen rendah", "Siswa cemas matematika"]},
     direction="BT", root_node=inti, arrow="end", colors=["amber"])          # akibat (atas)
c.text(-420, -150, "AKIBAT", size=15, weight=700, color=MUTED)
c.text(-420, 150, "PENYEBAB", size=15, weight=700, color=MUTED)
c.fit(aspect=16/9); c.save("pohon-masalah.svg")
```

## 3. Flowchart

**Simbol baku:** mulai/selesai = `pill`; proses = `round`/`rect`; keputusan = `diamond`; input/output = `parallelogram`; data/arsip = `cylinder`; persiapan = `hexagon`.

**Aturan:**
- Alur utama lurus ke bawah di kolom 0; cabang keluar ke kanan (kolom 1, 2). Satu titik mulai.
- Keputusan selalu punya tepat dua keluaran berlabel ("Ya"/"Tidak") — "Ya" lanjut lurus ke bawah.
- Loop balik lewat sisi kanan dengan `route="ortho"` (`from_side`, `to_side` eksplisit); tidak boleh ada garis bersilangan.
- Jarak baris ≥ 150 bila ada belah ketupat (bentuknya tinggi) agar label panah muat; teks di belah ketupat ≤ 4 kata (pertanyaan diakhiri "?").
- Flowchart tinggi-sempit tampak kecil di kanvas 16:9 → `c.fit(aspect=4/3)` atau tanpa `aspect`, atau susun dalam dua kolom yang dibaca atas→bawah lalu pindah kolom.
- Lebih dari ±12 simbol → pecah menjadi beberapa flowchart atau gunakan sub-proses.

```python
c = Canvas(title="Flowchart remedial", desc="Alur penentuan remedial setelah asesmen")
g = Grid(x0=0, y0=0, col=300, row=150)
s  = c.node(*g(0, 0), "Mulai", shape="pill", color="green", style="solid")
i  = c.node(*g(0, 1), "Input nilai asesmen", shape="parallelogram", color="slate")
d  = c.node(*g(0, 2), "Nilai ≥ KKTP?", shape="diamond", color="amber")
r  = c.node(*g(1, 2), "Remedial terarah", color="coral")
p  = c.node(*g(0, 3), "Pengayaan", color="teal")
e  = c.node(*g(0, 4), "Selesai", shape="pill", color="green", style="solid")
c.edge(s, i); c.edge(i, d)
c.edge(d, p, label="Ya"); c.edge(d, r, label="Tidak")
c.edge(r, i, route="ortho", from_side="top", to_side="right", label="tes ulang")
c.edge(p, e)
c.heading("Alur Tindak Lanjut Asesmen")
c.fit(aspect=4/3); c.save("flowchart.svg")
```

Varian beranimasi (muncul bertahap mengikuti alur): kumpulkan node & edge dalam urutan baca lalu `c.reveal([s, e1, i, e2, d, [e3, e4], [p, r], ...])` — node dan panah yang menuju ke sana muncul bersama.

## 4. Diagram blok (sistem)

**Anatomi:** masukan (kiri) → blok-blok proses → keluaran (kanan); umpan balik kembali di bawah dengan rute siku. Subsistem dibingkai kotak putus-putus berjudul.

**Aturan:** blok berukuran seragam (`w=`, `h=` sama) agar terlihat sebagai sistem; label sinyal di panah (`label=`), bukan di dalam blok. Aliran materi/energi/data bisa dihidupkan dengan `c.flow(edges)`.

```python
c = Canvas(title="Diagram blok kendali suhu", desc="Sistem kendali suhu dengan umpan balik sensor")
g = Grid(0, 0, 250, 150)
W, H = 170, 74
a = c.node(*g(0, 0), "Setpoint", shape="parallelogram", color="slate", w=W, h=H)
b = c.node(*g(1, 0), "Pengendali", color="blue", w=W, h=H)
d = c.node(*g(2, 0), "Pemanas", color="teal", w=W, h=H)
r = c.node(*g(3, 0), "Ruangan", color="amber", w=W, h=H)
s = c.node(*g(2, 1), "Sensor suhu", color="purple", w=W, h=H)
e = [c.edge(a, b), c.edge(b, d, label="sinyal"), c.edge(d, r, label="panas"),
     c.edge(r, s, route="ortho", from_side="bottom", to_side="right"),
     c.edge(s, b, route="ortho", from_side="left", to_side="bottom", label="umpan balik")]
# bingkai subsistem
x0, y0, x1, y1 = b.x - 24, b.y - 44, d.right + 24, s.bottom + 20
c.add(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" rx="14" fill="none" '
      f'stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="7 6"/>', layer="back", bbox=(x0, y0, x1, y1))
c.text(x0 + 14, y0 + 20, "Termostat", size=15, weight=700, color=MUTED, anchor="start")
c.flow(e)
c.fit(aspect=16/9); c.save("diagram-blok.svg")
```

## 5. Swimlane

**Anatomi:** jalur horizontal per pelaku (guru, siswa, orang tua…), judul jalur di kiri; langkah ditempatkan di jalur pelakunya, urutan waktu ke kanan.

```python
c = Canvas(title="Swimlane tugas proyek", desc="Peran guru, siswa, dan orang tua dalam tugas proyek")
lanes = [("Guru", "blue"), ("Siswa", "teal"), ("Orang tua", "amber")]
LH, HEAD, COL = 130, 130, 250                       # tinggi jalur, lebar kepala jalur, jarak kolom
colx = lambda i: HEAD + 130 + i * COL
mid = lambda k: k * LH + LH / 2
steps = [(0, "Memberi tugas"), (1, "Menyusun rencana"), (2, "Mendampingi di rumah"),
         (1, "Presentasi"), (0, "Menilai & umpan balik")]          # (jalur, langkah) urut waktu
LW = colx(len(steps) - 1) + 130
for k, (name, col) in enumerate(lanes):
    y, p = k * LH, PALETTE[col]
    c.add(f'<rect x="0" y="{y}" width="{LW}" height="{LH}" fill="{p["tint"]}" fill-opacity="0.5" stroke="#CBD5E1"/>'
          f'<rect x="0" y="{y}" width="{HEAD}" height="{LH}" fill="{p["tint"]}" stroke="#CBD5E1"/>',
          layer="back", bbox=(0, y, LW, y + LH))
    c.text(HEAD / 2, y + LH / 2, name, size=18, weight=700, color=p["ink"])
nodes = [c.node(colx(i), mid(k), t, color=lanes[k][1], max_width=170) for i, (k, t) in enumerate(steps)]
for a, b in zip(nodes, nodes[1:]):
    if abs(a.cy - b.cy) < 1:
        c.edge(a, b)
    else:                                            # pindah jalur: keluar kanan, masuk dari atas/bawah
        c.edge(a, b, route="ortho", from_side="right", to_side="top" if b.cy > a.cy else "bottom")
c.fit(margin=30, aspect=16/9); c.save("swimlane.svg")
```

## 6. Mindmap

**Anatomi:** topik pusat (elips solid) → cabang utama (kotak lembut berwarna) → sub-cabang (pil outline) dengan kurva berwarna sama dengan cabangnya. Dibaca searah jarum jam dari kanan atas.

**Aturan:** 3–7 cabang utama; sub-cabang ≤ 8 per cabang; kata kunci, bukan kalimat (≤ 4 kata). Level ketiga boleh (`children` di dalam sub-cabang) tetapi jaga total ≤ ±40 node. `mindmap()` membagi cabang kiri–kanan agar tinggi kedua sisi seimbang.

```python
c = Canvas(title="Mindmap ekosistem")
mindmap(c, "Ekosistem", [
    {"text": "Komponen biotik", "children": ["Produsen", "Konsumen", "Pengurai"]},
    {"text": "Komponen abiotik", "children": ["Air", "Cahaya", "Tanah", "Suhu"]},
    {"text": "Interaksi", "children": ["Rantai makanan", "Simbiosis", "Kompetisi"]},
    {"text": "Contoh", "children": ["Sawah", "Hutan", "Laut"]},
])
c.fit(aspect=16/9); c.save("mindmap.svg")
```

## 7. Peta konsep

**Anatomi:** konsep (kotak) dihubungkan garis berlabel kata kerja sehingga terbaca sebagai proposisi: *Tumbuhan —melakukan→ Fotosintesis*. Konsep paling umum di atas, makin khusus makin ke bawah.

**Aturan:** setiap garis wajib berlabel; label 1–3 kata; panah menunjukkan arah baca proposisi; garis lurus atau `route="curve"`. Hindari garis panjang yang melintasi konsep lain — atur ulang posisi dengan `Grid`.

```python
c = Canvas(title="Peta konsep fotosintesis")
g = Grid(0, 0, 260, 150)
t = c.node(*g(1, 0), "Tumbuhan hijau", color="green", style="solid")
f = c.node(*g(1, 1), "Fotosintesis", color="teal")
k = c.node(*g(0, 2), "Klorofil", color="green")
s = c.node(*g(1, 2), "Cahaya matahari", color="amber")
h = c.node(*g(2, 2), "Glukosa & oksigen", color="blue")
c.edge(t, f, label="melakukan"); c.edge(f, k, label="memerlukan")
c.edge(f, s, label="memerlukan"); c.edge(f, h, label="menghasilkan")
c.fit(aspect=16/9); c.save("peta-konsep.svg")
```

## 8. Fishbone (Ishikawa)

**Anatomi:** kepala ikan di kanan = akibat/masalah (dirumuskan sebagai masalah, mis. "Rendahnya …"); tulang punggung horizontal; tulang kategori miring ke atas/bawah; penyebab sebagai garis horizontal pendek dengan teks di atasnya.

**Kategori umum:** industri 6M — Manusia, Metode, Mesin, Material, Pengukuran, Lingkungan. Pendidikan — Siswa, Guru, Metode/Pembelajaran, Sarana, Lingkungan, Manajemen/Kebijakan, Orang tua.

**Aturan:** 4–6 kategori (genap terlihat paling seimbang), 2–4 penyebab per kategori, tiap penyebab ≤ 6 kata. Sub-penyebab → tulis di dalam kalimat ("… karena …") atau buat fishbone kedua untuk satu kategori.

```python
c = Canvas(title="Fishbone keterlambatan", desc="Penyebab siswa sering terlambat")
fishbone(c, "Siswa sering terlambat", {
    "Siswa": ["Tidur larut malam", "Kurang motivasi"],
    "Keluarga": ["Orang tua berangkat kerja pagi", "Jarak rumah jauh"],
    "Sekolah": ["Gerbang ditutup tanpa pembinaan", "Jam masuk terlalu pagi"],
    "Lingkungan": ["Kemacetan di jalan utama", "Angkutan umum terbatas"],
})
c.heading("Mengapa Siswa Sering Terlambat?")
c.fit(aspect=16/9); c.save("fishbone.svg")
```

## 9. Siklus

**Anatomi:** 3–7 tahap pada lingkaran, panah melengkung searah jarum jam, judul siklus di tengah.

**Aturan:** tahap pertama di posisi jam 12; `shape="circle"` untuk label pendek, `round` + `sub` untuk tahap dengan keterangan. Siklus yang merupakan proses fisik (siklus air, siklus batuan) lebih kuat sebagai ilustrasi (Mode B) daripada lingkaran abstrak — gunakan `cycle()` untuk siklus konseptual (PDCA, siklus inkuiri, siklus belajar Kolb).

```python
c = Canvas(title="Siklus inkuiri")
cycle(c, [{"text": "Orientasi", "sub": "masalah nyata"}, {"text": "Hipotesis", "sub": "dugaan awal"},
          {"text": "Eksperimen", "sub": "kumpulkan data"}, {"text": "Analisis", "sub": "olah data"},
          {"text": "Simpulan", "sub": "jawab masalah"}], r=230, center="Siklus Inkuiri")
c.fit(aspect=16/9); c.save("siklus.svg")
```

## 10. Timeline

**Horizontal** (`timeline()`): ≤ 8 peristiwa; label berselang atas/bawah; tanggal tebal berwarna, keterangan ≤ 12 kata. Jarak antar-titik sama (urutan), kecuali skala waktu penting — maka hitung `x` dari tahun sendiri dan pakai Mode C.

```python
c = Canvas(title="Timeline")
timeline(c, [("1908", "Budi Utomo berdiri"), ("1928", "Sumpah Pemuda"),
             ("1945", "Proklamasi Kemerdekaan"), ("1998", "Reformasi")], x0=0, x1=1000)
c.heading("Tonggak Sejarah"); c.fit(aspect=16/9); c.save("timeline.svg")
```

**Vertikal** (lebih dari 8 peristiwa atau keterangan panjang, cocok untuk modul potret):

```python
c = Canvas(title="Timeline vertikal")
events = [("07.00", "Apel pagi"), ("07.30", "Literasi 15 menit"), ("07.45", "Pembelajaran inti"),
          ("10.00", "Istirahat"), ("10.30", "Projek kelompok"), ("12.00", "Refleksi & doa")]
X, Y0, DY = 0, 0, 90
c.add(f'<line x1="{X}" y1="{Y0 - 30}" x2="{X}" y2="{Y0 + DY * (len(events) - 1) + 30}" stroke="#CBD5E1" stroke-width="4"/>',
      layer="back", bbox=(X - 2, Y0 - 30, X + 2, Y0 + DY * len(events)))
for k, (t, s) in enumerate(events):
    y = Y0 + k * DY
    col = PALETTE[SERIES[k % len(SERIES)]]
    c.add(f'<circle cx="{X}" cy="{y}" r="11" fill="{col["base"]}" stroke="#fff" stroke-width="3"/>', bbox=(X - 11, y - 11, X + 11, y + 11))
    c.text(X - 28, y, t, size=18, weight=700, color=col["ink"], anchor="end")
    c.text(X + 28, y, s, size=17, anchor="start", max_width=360)
c.fit(aspect=3/4); c.save("timeline-vertikal.svg")
```

## 11. Proses bertahap (chevron)

Untuk 3–6 tahap linear tanpa percabangan (langkah praktikum, sintaks model pembelajaran). Nomor tahap besar, judul, lalu keterangan di bawah chevron.

```python
c = Canvas(title="Sintaks PjBL")
steps = ["Pertanyaan mendasar", "Mendesain proyek", "Menyusun jadwal", "Memantau", "Menguji hasil", "Evaluasi"]
W, H, A, GAP = 200, 86, 26, 8
for k, s in enumerate(steps):
    x = k * (W + GAP)
    col = PALETTE[SERIES[k % len(SERIES)]]
    pts = [(x, 0), (x + W - A, 0), (x + W, H / 2), (x + W - A, H), (x, H), (x + A, H / 2)]
    if k == 0:
        pts[5] = (x, H / 2)
    c.add('<polygon points="' + " ".join(f"{px},{py}" for px, py in pts) + f'" fill="{col["solid"]}"/>',
          layer="back", bbox=(x, 0, x + W, H))
    c.text(x + W / 2 + 6, H / 2, f"{k + 1}", size=30, weight=800, color="#FFFFFF")
    c.text(x + W / 2, H + 34, s, size=16, weight=600, color=col["ink"], max_width=W - 20, valign="top")
c.fit(aspect=16/9); c.save("chevron.svg")
```

## 12. Venn

**Aturan:** 2–3 himpunan; lingkaran transparan (`fill-opacity` 0.15–0.2) dengan garis tegas; nama himpunan di **luar** lingkaran; isi tiap daerah di tengah daerahnya; irisan sempit → isi singkat. Lebih dari 3 himpunan → tabel perbandingan.

```python
c = Canvas(title="Venn tumbuhan dan hewan", desc="Persamaan dan perbedaan tumbuhan dan hewan")
R, D = 210, 135                                    # jari-jari, jarak pusat ke tengah
for name, col, dx in [("Tumbuhan", "green", -D), ("Hewan", "blue", D)]:
    p = PALETTE[col]
    c.add(f'<circle cx="{dx}" cy="0" r="{R}" fill="{p["base"]}" fill-opacity="0.16" stroke="{p["base"]}" stroke-width="3"/>',
          layer="back", bbox=(dx - R, -R, dx + R, R))
    c.text(dx + (-1 if dx < 0 else 1) * 90, -R - 26, name, size=22, weight=700, color=p["ink"])
c.text(-D - 70, 0, "Membuat makanan sendiri\nTidak berpindah tempat\nPunya dinding sel", size=16, max_width=150)
c.text(D + 70, 0, "Memakan makhluk lain\nBerpindah tempat\nTanpa dinding sel", size=16, max_width=150)
c.text(0, 0, "Bernapas\nTumbuh\nBerkembang biak", size=16, weight=600, max_width=110)
c.fit(aspect=16/9); c.save("venn.svg")
```

Untuk 3 himpunan: pusat di sudut segitiga sama sisi (`dx, dy` = `(-D, D*0.58)`, `(D, D*0.58)`, `(0, -D*1.15)`), isi irisan bertiga di titik tengah.

## 13. Matriks 2×2, SWOT, kuadran

**Aturan:** empat kotak sama besar; judul kuadran tebal di pojok kiri atas kotaknya; isi poin pendek. Untuk kuadran prioritas (penting/mendesak), beri label sumbu di luar kotak dan panah sumbu.

```python
c = Canvas(title="Analisis SWOT", desc="SWOT program literasi sekolah")
Q, G = 330, 12                                     # ukuran kuadran, celah
quad = [("Kekuatan", "green", 0, 0, ["Guru antusias", "Pojok baca tiap kelas"]),
        ("Kelemahan", "coral", 1, 0, ["Koleksi buku lama", "Jadwal belum rutin"]),
        ("Peluang", "blue", 0, 1, ["Hibah buku dinas", "Relawan orang tua"]),
        ("Ancaman", "amber", 1, 1, ["Gawai di rumah", "Waktu belajar padat"])]
for title, col, i, j, items in quad:
    x, y = i * (Q + G), j * (Q * 0.62 + G)
    p = PALETTE[col]
    c.add(f'<rect x="{x}" y="{y}" width="{Q}" height="{Q * 0.62}" rx="14" fill="{p["tint"]}" stroke="{p["base"]}" stroke-width="2"/>',
          layer="back", bbox=(x, y, x + Q, y + Q * 0.62))
    c.text(x + 22, y + 34, title, size=22, weight=700, color=p["ink"], anchor="start", valign="baseline")
    for k, it in enumerate(items):
        c.text(x + 22, y + 72 + k * 30, "• " + it, size=17, anchor="start", valign="baseline", color=INK)
c.fit(aspect=16/9); c.save("swot.svg")
```

## 14. Piramida & corong

`pyramid(c, levels)` — `levels` dari **atas ke bawah**. Piramida untuk tingkatan (Bloom, Maslow, rantai energi trofik); `funnel=True` untuk penyaringan (seleksi, konversi). 3–6 lapis. Teks puncak yang tidak muat otomatis dipindah ke samping dengan garis penunjuk. `style="soft"` untuk versi lembut.

```python
c = Canvas(title="Piramida energi")
pyramid(c, [{"text": "Konsumen III", "sub": "10 kkal"}, {"text": "Konsumen II", "sub": "100 kkal"},
            {"text": "Konsumen I", "sub": "1.000 kkal"}, {"text": "Produsen", "sub": "10.000 kkal"}],
        base_width=700, height=420)
c.heading("Piramida Energi"); c.fit(aspect=16/9); c.save("piramida.svg")
```

## 15. Pengatur grafis kelas

**T-chart** (dua kolom banding): dua kotak berdampingan dengan judul berwarna di atas, garis pemisah tebal.
**KWL** (Know–Want–Learned): tiga kolom sama lebar, judul kolom berisi pertanyaan pemandu.
**Frayer**: empat kuadran (Definisi, Ciri-ciri, Contoh, Bukan contoh) mengelilingi elips konsep di tengah.

```python
c = Canvas(title="Model Frayer pecahan")
Q, H = 300, 190
for (title, col, i, j) in [("Definisi", "blue", 0, 0), ("Ciri-ciri", "teal", 1, 0),
                           ("Contoh", "green", 0, 1), ("Bukan contoh", "coral", 1, 1)]:
    p = PALETTE[col]
    x, y = (i - 1) * Q, (j - 1) * H
    c.add(f'<rect x="{x}" y="{y}" width="{Q}" height="{H}" fill="{p["tint"]}" stroke="#FFFFFF" stroke-width="6"/>',
          layer="back", bbox=(x, y, x + Q, y + H))
    c.text(x + (24 if i == 0 else Q - 24), y + (34 if j == 0 else H - 22), title, size=19, weight=700,
           color=p["ink"], anchor="start" if i == 0 else "end", valign="baseline")
c.node(0, 0, "Pecahan", shape="ellipse", style="solid", color="slate", size=24, w=200, h=96)
c.fit(aspect=16/9); c.save("frayer.svg")
```

Kotak isian dibiarkan kosong bila dipakai sebagai LKPD; beri `<desc>` yang menjelaskan cara pakai.

## 16. Ilustrasi sains berlabel

Contoh: bagian bunga, sel hewan/tumbuhan, lapisan bumi, organ pencernaan, bagian daun.

**Aturan:**
- Objek di tengah/kiri, ukurannya ±55–65% tinggi kanvas; label di satu kolom (atau dua kolom kiri–kanan) yang **rata** dengan jarak vertikal sama.
- Garis penunjuk (`c.callout`) berakhir dengan titik tepat di bagian yang dimaksud; garis tidak saling silang — paling rapi bila garisnya mendatar sejajar (label setinggi titiknya, jarak antar-label ≥ 40 px) atau, bila titik berdekatan, siku (`elbow=True`) dengan label diurutkan dari atas ke bawah sesuai posisi titiknya.
- Bentuk organik dengan `path` kurva (Q/C), warna mendekati aslinya tetapi lembut; bagian yang dibahas diberi warna tegas, sisanya netral.
- Proporsi dan jumlah bagian harus benar secara ilmiah (mis. urutan lapisan bumi, letak organel).

```python
c = Canvas(title="Lapisan bumi", desc="Penampang bumi: kerak, mantel, inti luar, dan inti dalam")
layers = [("Kerak", 260, "#8B5E3C"), ("Mantel", 248, "#E0940F"), ("Inti luar", 140, "#DE5846"), ("Inti dalam", 70, "#F6C344")]
for name, r, col in layers:                                   # penampang: lingkaran konsentris, luar → dalam
    c.add(f'<circle cx="0" cy="0" r="{r}" fill="{col}"/>', layer="back", bbox=(-r, -r, r, r))
import math
a = math.radians(-50)                                         # titik pada satu sinar miring, satu di tiap lapisan
for name, r_mid in [("Kerak", 254), ("Mantel", 195), ("Inti luar", 105), ("Inti dalam", 35)]:
    px, py = r_mid * math.cos(a), r_mid * math.sin(a)
    c.callout(px, py, 330, py, name, size=20, weight=600)     # garis mendatar sejajar: tidak saling silang
c.heading("Lapisan Bumi")
c.fit(aspect=16/9); c.save("lapisan-bumi.svg")
```

## 17. Diagram fisika

Hitung koordinat dengan Python — ketepatan geometri adalah isinya.

- **Diagram gaya (free-body):** benda sebagai kotak sederhana; vektor gaya dari pusat benda (atau titik kerja), **panjang sebanding besar gaya**; label `F`, `w`, `N`, `f` dekat ujung panah. Indeks bawah: `<tspan font-size="70%" dy="5">g</tspan>` lalu kembalikan `dy="-5"` (hindari `baseline-shift`, tidak konsisten di PowerPoint).
- **Rangkaian listrik:** kabel siku (horizontal/vertikal saja) pada grid; simbol baku — baterai (garis panjang = kutub +, garis pendek = kutub −), resistor (persegi panjang IEC atau zig-zag), lampu (lingkaran bersilang), saklar (garis miring), amperemeter/voltmeter (lingkaran berhuruf A/V). Bila dianimasikan, tegaskan arah: **arus konvensional dari + ke −** di luar baterai (elektron berlawanan) — tulis di legenda.
- **Cahaya/optik:** sumbu utama tipis, titik F dan 2F diberi label; sinar istimewa dihitung dari persamaan lensa `1/f = 1/s + 1/s'`; sinar nyata garis penuh, perpanjangan sinar putus-putus; bayangan maya putus-putus.
- **Gelombang:** path dari sampel `y = A·sin(2πx/λ)`; tandai amplitudo dan panjang gelombang dengan panah ukur berujung dua (`arrow="both"`); puncak/lembah diberi label.

```python
import math
c = Canvas(title="Gelombang transversal")
A, L, N = 60, 240, 3                     # amplitudo, panjang gelombang, jumlah gelombang
pts = [(x, -A * math.sin(2 * math.pi * x / L)) for x in range(0, L * N + 1, 4)]
d = "M" + " L".join(f"{x},{y:.1f}" for x, y in pts)
c.add(f'<line x1="-20" y1="0" x2="{L*N+20}" y2="0" stroke="#CBD5E1" stroke-width="1.5"/>', layer="back")
c.add(f'<path d="{d}" fill="none" stroke="#3A72DB" stroke-width="4" stroke-linecap="round"/>', bbox=(0, -A, L * N, A))
c.edge((L / 4, -A - 40), (L / 4 + L, -A - 40), arrow="both", color=INK, label="λ")
c.edge((L * 2 + L / 4, 0), (L * 2 + L / 4, -A), arrow="both", color=INK)     # amplitudo tepat di puncak
c.text(L * 2 + L / 4 + 14, -A / 2, "A", size=20, weight=700, anchor="start")
c.callout(L / 4, -A, -60, -A, "puncak", size=16)                 # garis penunjuk di atas kurva, tidak memotongnya
c.callout(3 * L / 4, A, 3 * L / 4 + 60, A + 50, "lembah", size=16)
c.fit(aspect=16/9); c.save("gelombang.svg")
```

## 18. Grafik & bangun matematika

- **Grafik fungsi:** tentukan rentang data → petakan ke layar (`sx = X0 + (x - xmin) * kx`, `sy = Y0 - (y - ymin) * ky`; ingat sumbu y SVG terbalik). Garis bantu kisi tipis `#E5E7EB`, sumbu `#374151` 2 px dengan panah, angka skala 14–15 px, kurva 3–4 px berwarna. Titik penting (potong sumbu, puncak) diberi titik + label koordinat.
- **Garis bilangan & pecahan:** jarak skala sama; pecahan sebagai batang yang dibagi sama besar dengan bagian terarsir.
- **Bangun datar/ruang:** sisi tersembunyi putus-putus; sudut dengan busur kecil + label; ukuran sisi di tengah sisi, di luar bangun.

```python
c = Canvas(title="Grafik fungsi kuadrat", desc="Grafik y = x² − 4 dengan titik potong sumbu x di −2 dan 2")
xmin, xmax, ymin, ymax, k = -4, 4, -5, 12, 42
X = lambda x: (x - xmin) * k
Y = lambda y: -(y - ymin) * k * 0.55
for gx in range(xmin, xmax + 1):
    c.add(f'<line x1="{X(gx)}" y1="{Y(ymin)}" x2="{X(gx)}" y2="{Y(ymax)}" stroke="#E5E7EB"/>', layer="back")
    if gx: c.text(X(gx), Y(0) + 20, str(gx), size=14, color=MUTED)
for gy in range(ymin, ymax + 1, 2):
    c.add(f'<line x1="{X(xmin)}" y1="{Y(gy)}" x2="{X(xmax)}" y2="{Y(gy)}" stroke="#E5E7EB"/>', layer="back")
    if gy: c.text(X(0) - 10, Y(gy), str(gy), size=14, color=MUTED, anchor="end")
c.edge((X(xmin), Y(0)), (X(xmax) + 20, Y(0)), color="#374151")
c.edge((X(0), Y(ymin)), (X(0), Y(ymax) - 20), color="#374151")
pts = [(x / 20, (x / 20) ** 2 - 4) for x in range(-78, 79)]
c.add('<path d="M' + " L".join(f"{X(x):.1f},{Y(y):.1f}" for x, y in pts) + '" fill="none" stroke="#DE5846" stroke-width="4"/>',
      bbox=(X(xmin), Y(ymax), X(xmax), Y(ymin)))
for px in (-2, 2):                                 # label di sisi yang kosong (di dalam parabola)
    c.add(f'<circle cx="{X(px)}" cy="{Y(0)}" r="6" fill="#DE5846"/>')
    c.text(X(px) - px * 6, Y(0) - 16, f"({px}, 0)", size=15, weight=600, anchor="start" if px < 0 else "end")
c.text(X(3.1), Y(10.5), "y = x² − 4", size=20, weight=700, color="#B5382A", anchor="end")
c.fit(aspect=16/9); c.save("grafik-kuadrat.svg")
```
