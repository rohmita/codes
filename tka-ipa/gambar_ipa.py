"""Gambar IPA: SVG tulis tangan bergaya buku teks (mengikuti skill svg-maker).
Teks alternatif sengaja tidak menyebut jawaban."""
import math
from gambar import _svg, _t, _l, _r, _p, _c, ggb, INK, BIRU, BIRU_M, HIJAU, HIJAU_M, JINGGA, JINGGA_M, UNGU, UNGU_M

KUNING, COKLAT = "#fde68a", "#a16207"


def panah(x1, y1, x2, y2, warna=INK, sw=2):
    a = math.atan2(y2 - y1, x2 - x1)
    kepala = [(x2, y2)] + [(x2 - 11 * math.cos(a + d), y2 - 11 * math.sin(a + d)) for d in (.45, -.45)]
    return _l(x1, y1, x2 - 6 * math.cos(a), y2 - 6 * math.sin(a), warna, sw) + _p(kepala, warna, warna, 1)


def kotak(cx, cy, teks, w=120, h=40, isi=BIRU):
    baris = teks.split("\n")
    s = _r(cx - w / 2, cy - h / 2, w, h, isi)
    for i, b in enumerate(baris):
        s += _t(cx, cy + 5 + (i - (len(baris) - 1) / 2) * 18, b, size=15)
    return s


def nomor(x, y, n):
    return _c(x, y, 12, "#fff", INK) + _t(x, y + 5, n, size=14, weight=700)


def penunjuk(x1, y1, x2, y2, n):
    return _l(x1, y1, x2, y2, INK, 1.2) + _c(x1, y1, 2.5, INK) + nomor(x2, y2, n)


def alur(label, kolom=3, w=130, alt="Bagan alur"):
    """Kotak berurutan dengan panah; turun baris bila lebih dari `kolom`."""
    gx, gy, s = w + 46, 90, ""
    pos = []
    for i in range(len(label)):
        br, kl = divmod(i, kolom)
        if br % 2:
            kl = kolom - 1 - kl
        pos.append((14 + w / 2 + kl * gx, 30 + br * gy))
    for (x1, y1), (x2, y2) in zip(pos, pos[1:]):
        if y1 == y2:
            d = 1 if x2 > x1 else -1
            s += panah(x1 + d * w / 2, y1, x2 - d * w / 2, y2)
        else:
            s += panah(x1, y1 + 22, x2, y2 - 22)
    for (x, y), t in zip(pos, label):
        s += kotak(x, y, t, w, 44, JINGGA if t == "?" else BIRU)
    baris = (len(label) - 1) // kolom + 1
    return _svg(28 + min(kolom, len(label)) * gx - 46, 60 + (baris - 1) * gy, s, alt)


def siklus(label, alt="Bagan daur", w=128):
    n, cx, cy, rx, ry, s = len(label), 220, 150, 140, 108, ""
    pos = [(cx + rx * math.cos(math.radians(-90 + i * 360 / n)), cy + ry * math.sin(math.radians(-90 + i * 360 / n))) for i in range(n)]
    for i in range(n):
        (x1, y1), (x2, y2) = pos[i], pos[(i + 1) % n]
        dx, dy = x2 - x1, y2 - y1
        # potong di tepi kotak
        t = min((w / 2 + 6) / abs(dx) if dx else 9, 28 / abs(dy) if dy else 9)
        s += panah(x1 + dx * t, y1 + dy * t, x2 - dx * t, y2 - dy * t)
    for (x, y), t in zip(pos, label):
        s += kotak(x, y, t, w, 44, JINGGA if t in ("?", "X", "Y") else HIJAU)
    return _svg(440, 300, s, alt)


def jejaring(simpul, sisi, w=520, h=300, alt="Jaring-jaring makanan"):
    """simpul = {nama:(x,y)}; sisi = [(dari, ke)] (panah: dimakan oleh)."""
    s = ""
    for a, b in sisi:
        (x1, y1), (x2, y2) = simpul[a], simpul[b]
        dx, dy = x2 - x1, y2 - y1
        t = min(60 / abs(dx) if dx else 9, 24 / abs(dy) if dy else 9)
        s += panah(x1 + dx * t, y1 + dy * t, x2 - dx * t, y2 - dy * t, "#4b5563", 1.8)
    for nama, (x, y) in simpul.items():
        s += kotak(x, y, nama, 108, 38, HIJAU)
    return _svg(w, h, s, alt + ". Panah: " + "; ".join(f"{a} ke {b}" for a, b in sisi))


def tumbuhan():
    s = _r(20, 224, 300, 96, "#fef3c7", "none") + _l(20, 224, 320, 224, COKLAT, 2)
    s += _r(165, 74, 10, 152, "#65a30d", "#365314")
    for dx, dy in ((-52, 66), (-22, 82), (8, 86), (38, 74), (58, 52)):
        s += f'<path d="M170,226 Q{170+dx*.4},{250} {170+dx},{226+dy}" fill="none" stroke="{COKLAT}" stroke-width="3"/>'
    for x, y, rot in ((126, 156, 25), (214, 124, -25)):
        s += f'<ellipse cx="{x}" cy="{y}" rx="44" ry="19" transform="rotate({rot} {x} {y})" fill="#86efac" stroke="#166534" stroke-width="1.6"/>'
    for i in range(6):
        a = i * 60
        s += f'<ellipse cx="170" cy="40" rx="13" ry="27" transform="rotate({a} 170 62)" fill="#fbcfe8" stroke="#be185d"/>'
    s += _c(170, 62, 13, KUNING)
    s += penunjuk(186, 56, 286, 40, "1") + penunjuk(226, 122, 292, 116, "2") + penunjuk(175, 196, 286, 190, "3") + penunjuk(190, 282, 292, 282, "4")
    return _svg(340, 330, s, "Gambar tumbuhan berbunga dengan empat bagian bernomor 1 sampai 4")


def bunga():
    s = _l(200, 250, 200, 318, "#4d7c0f", 10)
    for rot, cx in ((-42, 130), (42, 270)):
        s += f'<ellipse cx="{cx}" cy="150" rx="40" ry="90" transform="rotate({rot} {cx} 150)" fill="#fbcfe8" stroke="#be185d" stroke-width="1.6"/>'
    s += _p([(160, 232), (128, 272), (186, 250)], "#86efac", "#166534") + _p([(240, 232), (272, 272), (214, 250)], "#86efac", "#166534")
    s += f'<ellipse cx="200" cy="232" rx="28" ry="30" fill="#bbf7d0" stroke="#166534" stroke-width="1.6"/>' + _c(200, 236, 7, "#fff", "#166534")
    s += _l(200, 202, 200, 92, "#166534", 6) + f'<ellipse cx="200" cy="86" rx="15" ry="9" fill="#65a30d" stroke="#365314"/>'
    for x, tx in ((176, 160), (224, 240)):
        s += f'<path d="M{x},222 Q{tx},180 {tx},122" fill="none" stroke="{COKLAT}" stroke-width="3"/>'
        s += f'<ellipse cx="{tx}" cy="114" rx="10" ry="16" fill="{KUNING}" stroke="{COKLAT}" stroke-width="1.6"/>'
    s += penunjuk(204, 84, 300, 40, "1") + penunjuk(160, 110, 70, 44, "2") + penunjuk(285, 140, 356, 130, "3") + penunjuk(226, 244, 330, 270, "4")
    return _svg(400, 326, s, "Gambar penampang bunga dengan empat bagian bernomor 1 sampai 4")


def mata():
    s = _c(190, 130, 96, "#f9fafb", INK, 2)
    s += f'<path d="M104,88 Q56,130 104,172" fill="{BIRU}" stroke="{INK}" stroke-width="2"/>'
    s += f'<ellipse cx="120" cy="130" rx="14" ry="34" fill="#e0f2fe" stroke="{INK}" stroke-width="1.6"/>'
    s += _l(108, 82, 110, 108, "#7c2d12", 6) + _l(108, 178, 110, 152, "#7c2d12", 6)
    s += f'<path d="M232,44 A96,96 0 0 1 232,216" fill="none" stroke="#dc2626" stroke-width="7"/>'
    s += _p([(283, 120), (340, 132), (340, 158), (282, 146)], KUNING)
    s += penunjuk(84, 122, 30, 70, "1") + penunjuk(124, 142, 40, 216, "2") + penunjuk(270, 80, 340, 40, "3") + penunjuk(322, 146, 344, 214, "4")
    return _svg(380, 250, s, "Gambar penampang mata dengan empat bagian bernomor 1 sampai 4")


def model_napas():
    s = f'<path d="M110,90 H230 Q260,90 260,130 V250 H80 V130 Q80,90 110,90 Z" fill="#f0f9ff" stroke="{INK}" stroke-width="2"/>'
    s += _r(160, 24, 20, 66, "#e5e7eb") + _l(170, 90, 126, 132, INK, 7) + _l(170, 90, 214, 132, INK, 7) + _l(170, 26, 170, 90, "#e5e7eb", 7)
    for x in (122, 218):
        s += f'<ellipse cx="{x}" cy="164" rx="30" ry="38" fill="#fca5a5" stroke="#b91c1c" stroke-width="1.6"/>'
    s += f'<path d="M80,250 Q170,296 260,250" fill="#d1d5db" stroke="{INK}" stroke-width="2"/>'
    s += _r(160, 272, 20, 26, "#9ca3af")
    s += _t(300, 40, "pipa") + _l(182, 40, 282, 36) + _t(312, 170, "balon") + _l(248, 164, 290, 166) + _t(322, 262, "membran karet") + _l(246, 262, 272, 260)
    s += panah(170, 300, 170, 330) + _t(186, 324, "ditarik", "start")
    return _svg(380, 340, s, "Model alat pernapasan: botol berisi dua balon yang terhubung ke pipa, dengan membran karet di dasar yang ditarik ke bawah")


def peredaran():
    s = kotak(230, 40, "Paru-paru", 140, 46, BIRU) + kotak(230, 150, "Jantung", 140, 52, "#fecaca") + kotak(230, 262, "Seluruh tubuh", 140, 46, HIJAU)
    s += panah(180, 124, 180, 63) + panah(280, 63, 280, 124) + panah(280, 176, 280, 239) + panah(180, 239, 180, 176)
    s += nomor(160, 92, "1") + nomor(302, 92, "2") + nomor(302, 208, "3") + nomor(160, 208, "4")
    return _svg(460, 300, s, "Bagan peredaran darah antara paru-paru, jantung, dan seluruh tubuh dengan aliran bernomor 1 sampai 4")


def partikel():
    s = ""
    pola = {"A": [(20 + i * 26, 62 + j * 26) for i in range(4) for j in range(4)],
            "B": [(20, 30), (78, 22), (52, 66), (100, 92), (26, 112), (74, 130)],
            "C": [(16, 138), (42, 130), (68, 140), (96, 132), (26, 112), (54, 108), (82, 110), (40, 86), (72, 84)]}
    for k, (nama, titik) in enumerate(pola.items()):
        x = 16 + k * 160
        s += _r(x, 10, 122, 152, "#fff")
        for px, py in titik:
            s += _c(x + px, 10 + py - 2, 10, UNGU_M, "#4c1d95", 1)
        s += _t(x + 61, 190, "Wadah " + nama, weight=700)
    return _svg(490, 202, s, "Susunan partikel zat dalam tiga wadah, A, B, dan C, dengan jarak dan keteraturan yang berbeda")


def wujud():
    s = kotak(230, 44, "GAS", 110, 46, UNGU) + kotak(80, 236, "PADAT", 110, 46, BIRU) + kotak(380, 236, "CAIR", 110, 46, HIJAU)
    s += panah(137, 226, 323, 226) + panah(323, 250, 137, 250) + nomor(230, 208, "1") + nomor(230, 270, "2")
    s += panah(372, 212, 268, 68) + panah(244, 70, 346, 212) + nomor(342, 130, "3") + nomor(270, 156, "4")
    s += panah(66, 212, 184, 58) + panah(208, 70, 94, 212) + nomor(104, 126, "5") + nomor(182, 152, "6")
    return _svg(460, 296, s, "Bagan perubahan wujud antara padat, cair, dan gas dengan panah bernomor 1 sampai 6")


def saringan():
    s = f'<path d="M90,30 H250 L250,210 L190,250 V268 H150 V250 L90,210 Z" fill="#fff" stroke="{INK}" stroke-width="2"/>'
    for y, warna, lab in ((62, "#d1d5db", "kerikil"), (100, "#fde68a", "pasir"), (138, "#374151", "arang"), (176, "#e7e5e4", "ijuk")):
        s += _r(91, y, 158, 38, warna, "none") + _l(250, y + 19, 290, y + 19, INK, 1) + _t(298, y + 24, lab, "start")
    s += _t(170, 20, "air keruh") + panah(170, 26, 170, 56) + panah(170, 270, 170, 296) + _r(120, 300, 100, 34, BIRU) + _t(170, 322, "hasil")
    return _svg(380, 344, s, "Alat penjernih air sederhana berlapis kerikil, pasir, arang, dan ijuk")


def tuas(susunan):
    """susunan = tiga huruf dari kiri ke kanan: T(tumpu), B(beban), K(kuasa)."""
    s = _r(30, 100, 360, 12, "#d6d3d1")
    for x, jenis in zip((50, 210, 370), susunan):
        if jenis == "T":
            s += _p([(x, 112), (x - 22, 150), (x + 22, 150)], "#9ca3af") + _t(x, 172, "titik tumpu", weight=700)
        elif jenis == "B":
            s += _r(x - 22, 56, 44, 44, JINGGA) + _t(x, 40, "beban", weight=700)
        else:
            naik = susunan[2] == "K" and susunan[0] == "T" or susunan[1] == "K"
            s += (panah(x, 172, x, 116) if naik else panah(x, 44, x, 98)) + _t(x, 190 if naik else 34, "kuasa", weight=700)
    return _svg(420, 200, s, "Sebuah tuas dengan titik tumpu, beban, dan kuasa; urutan dari kiri: " +
                ", ".join({"T": "titik tumpu", "B": "beban", "K": "kuasa"}[c] for c in susunan))


def bidang_miring():
    s = ""
    for x0, panjang, nama, lab in ((20, 110, "Papan P", "panjang 1,5 m"), (200, 220, "Papan Q", "panjang 3 m")):
        s += _p([(x0, 160), (x0 + panjang, 160), (x0 + panjang, 70)], "#fef3c7")
        a = math.atan2(-90, panjang)
        mx, my = x0 + panjang * .5, 160 - 45
        s += f'<g transform="translate({mx:.1f},{my}) rotate({math.degrees(a):.1f})">' + _r(-18, -30, 36, 30, JINGGA) + "</g>"
        s += _t(x0 + panjang / 2, 186, nama, weight=700) + _t(x0 + panjang / 2, 206, lab, size=14)
        s += _t(x0 + panjang + 8, 120, "1 m", "start", 14)
    return _svg(480, 216, s, "Dua papan miring dengan tinggi sama 1 meter; papan P panjang 1,5 meter dan papan Q panjang 3 meter")


def katrol():
    s = _l(20, 20, 440, 20, INK, 4)
    s += _l(110, 20, 110, 58) + _c(110, 90, 32, "#e5e7eb") + _c(110, 90, 4, INK)
    s += _l(78, 90, 78, 190) + _r(56, 190, 44, 40, JINGGA) + _l(142, 90, 142, 180) + panah(142, 180, 142, 220) + _t(160, 214, "tarik", "start") + _t(110, 262, "Katrol P", weight=700)
    s += _l(298, 20, 298, 130) + _c(330, 130, 32, "#e5e7eb") + _c(330, 130, 4, INK) + _l(362, 130, 362, 70) + panah(362, 70, 362, 34) + _t(378, 60, "tarik", "start")
    s += _l(330, 130, 330, 190) + _r(308, 190, 44, 40, JINGGA) + _t(330, 262, "Katrol Q", weight=700)
    return _svg(440, 276, s, "Katrol P dipasang tetap di langit-langit; katrol Q ikut bergerak bersama beban")


def _lampu(x, y, nama):
    return (_c(x, y, 18, KUNING) + _l(x - 13, y - 13, x + 13, y + 13) + _l(x - 13, y + 13, x + 13, y - 13)
            + _t(x, y - 26, nama, weight=700))


def _saklar(x, y, nama):
    return (_r(x - 24, y - 8, 48, 16, "#fff", "none") + _c(x - 20, y, 4, INK) + _c(x + 20, y, 4, INK)
            + _l(x - 20, y, x + 17, y) + _t(x, y - 14, nama, weight=700))


def _baterai(x, y):
    return (_r(x - 8, y - 20, 16, 40, "#fff", "none") + _l(x - 6, y - 18, x - 6, y + 18) + _l(x + 6, y - 9, x + 6, y + 9, INK, 5)
            + _t(x, y + 36, "baterai", size=14))


def rangkaian_seri():
    s = _r(40, 56, 320, 150, "none")
    s += _lampu(130, 56, "L1") + _lampu(270, 56, "L2") + _saklar(360 - 80, 206, "S") + _baterai(130, 206)
    return _svg(400, 252, s, "Rangkaian listrik: baterai, saklar S, lampu L1 dan L2 tersusun berderet dalam satu jalur")


def rangkaian_paralel():
    s = _r(40, 50, 320, 190, "none") + _l(40, 140, 360, 140)
    s += _saklar(130, 50, "S1") + _lampu(270, 50, "L1") + _saklar(130, 140, "S2") + _lampu(270, 140, "L2") + _baterai(200, 240)
    return _svg(400, 284, s, "Rangkaian listrik dengan dua cabang: cabang pertama berisi saklar S1 dan lampu L1, cabang kedua berisi saklar S2 dan lampu L2")


def magnet():
    def batang(x, y, kiri, kanan):
        return (_r(x, y, 62, 34, "#fca5a5" if kiri == "U" else BIRU) + _r(x + 62, y, 62, 34, "#fca5a5" if kanan == "U" else BIRU)
                + _t(x + 31, y + 23, kiri, weight=700) + _t(x + 93, y + 23, kanan, weight=700))
    s = ""
    for i, (a, b, c, d) in enumerate((("S", "U", "S", "U"), ("S", "U", "U", "S"), ("U", "S", "S", "U"))):
        y = 14 + i * 56
        s += _t(20, y + 23, str(i + 1), weight=700) + batang(44, y, a, b) + batang(206, y, c, d)
    return _svg(350, 180, s, "Tiga pasangan magnet batang bernomor. Pasangan 1: kutub berdekatan U dan S. Pasangan 2: U dan U. Pasangan 3: S dan S")


def pemantulan(sudut=35):
    a = math.radians(sudut)
    x, y = 4 * math.sin(a), 4 * math.cos(a)
    cmd = (f'M=(-4,0);N=(4,0);Segment(M,N);O=(0,0);P=({-x:.3f},{y:.3f});Q=({x:.3f},{y:.3f});T=(0,4.2);Segment(O,T);'
           f'Vector(P,O);Vector(O,Q);Angle(T,O,P,"{sudut}°");Text("cermin",(2.6,-0.55));Text("sinar datang",(-4.6,3.7));'
           f'Text("sinar pantul",(1.9,3.7));Text("garis normal",(-0.9,4.45))')
    return ggb(cmd, f"Sinar datang mengenai cermin datar dan membentuk sudut {sudut} derajat terhadap garis normal",
               w=440, h=290, xmin=-5, xmax=5, ymin=-1, ymax=5.1, labels="none", hide="M,N,O,P,Q,T")


def siklus_air():
    s = _r(0, 232, 480, 68, "#bfdbfe", "none") + _p([(300, 232), (400, 110), (480, 190), (480, 232)], "#a3e635", "#365314")
    s += _c(52, 46, 26, KUNING, "#d97706") + _t(52, 92, "Matahari", size=14)
    for cx, cy in ((180, 70), (330, 56)):
        for dx, dy, r in ((-24, 8, 20), (0, -6, 26), (26, 8, 20)):
            s += _c(cx + dx, cy + dy, r, "#e5e7eb", "none")
    s += panah(120, 226, 150, 106, BIRU_M, 3) + nomor(108, 160, "1")
    s += panah(218, 56, 280, 50, INK, 2) + nomor(248, 30, "2")
    for x in (324, 346, 368):
        s += _l(x, 94, x - 10, 130, BIRU_M, 3)
    s += nomor(392, 108, "3") + panah(392, 150, 256, 242, BIRU_M, 3) + nomor(322, 214, "4") + _t(80, 272, "laut", weight=700)
    return _svg(480, 300, s, "Daur air di laut dan pegunungan dengan empat proses bernomor 1 sampai 4")


def tata_surya():
    s = _r(0, 0, 560, 170, "#fff", "none") + _c(-20, 80, 62, KUNING, "#d97706")
    nama = ["Merkurius", "Venus", "?", "Mars", "Yupiter", "?", "Uranus", "Neptunus"]
    radius = [6, 10, 11, 8, 26, 22, 16, 16]
    x = 70
    for i, (n, r) in enumerate(zip(nama, radius)):
        x += r + 8
        s += _c(x, 80, r, BIRU if n != "?" else JINGGA)
        if i == 5:
            s += f'<ellipse cx="{x}" cy="80" rx="{r+12}" ry="7" fill="none" stroke="{INK}" stroke-width="1.6"/>'
        s += _l(x, 80 + r + 3, x, 122 if i % 2 == 0 else 146, "#9ca3af", 1)
        s += _t(x, 136 if i % 2 == 0 else 160, "X" if i == 2 else "Y" if i == 5 else n, size=14, weight=700 if n == "?" else 400)
        x += r + 14
    return _svg(int(x + 8), 172, s, "Urutan planet dari Matahari; planet ketiga diberi tanda X dan planet keenam diberi tanda Y")


def siang_malam():
    s = _c(66, 120, 58, KUNING, "#d97706") + _t(66, 200, "Matahari", size=14)
    for y in (70, 120, 170):
        s += panah(134, y, 208, y, "#d97706")
    s += _c(300, 120, 76, "#1e3a8a") + f'<path d="M300,44 A76,76 0 0 0 300,196 Z" fill="#93c5fd" stroke="{INK}"/>'
    s += _l(300, 24, 300, 216, INK, 1.4, "5 4") + _c(250, 110, 6, "#dc2626") + _t(250, 98, "A", weight=700)
    s += _c(348, 134, 6, "#dc2626") + _t(348, 122, "B", weight=700, fill="#fff") + _t(300, 232, "Bumi", size=14)
    return _svg(420, 240, s, "Sinar Matahari mengenai Bumi; titik A berada di sisi yang menghadap Matahari dan titik B di sisi sebaliknya")


def fase_bulan():
    s, r = "", 34
    for i in range(4):
        x = 56 + i * 104
        atas, bawah = f"{x},{50 - r}", f"{x},{50 + r}"
        s += _c(x, 50, r, "#374151")
        if i == 0:    # sabit
            s += f'<path d="M{atas} A{r},{r} 0 0 1 {bawah} A18,{r} 0 0 0 {atas} Z" fill="#fef08a"/>'
        elif i == 1:  # penuh
            s += _c(x, 50, r, "#fef08a")
        elif i == 2:  # separuh
            s += f'<path d="M{atas} A{r},{r} 0 0 1 {bawah} Z" fill="#fef08a"/>'
        s += _t(x, 108, f"Gambar {i + 1}", weight=700)
    return _svg(424, 118, s, "Empat penampakan Bulan bernomor 1 sampai 4 dengan bagian terang yang berbeda-beda")


def gerhana():
    s = _c(70, 90, 56, KUNING, "#d97706") + _t(70, 168, "Matahari", weight=700)
    s += _c(250, 90, 17, "#9ca3af") + _t(250, 168, "Bulan", weight=700)
    s += _c(390, 90, 36, "#93c5fd") + _t(390, 168, "Bumi", weight=700)
    s += _l(70, 34, 390, 92, "#6b7280", 1, "5 4") + _l(70, 146, 390, 88, "#6b7280", 1, "5 4")
    return _svg(450, 180, s, "Matahari, Bulan, dan Bumi berada pada satu garis dengan Bulan di tengah")


def lapisan_bumi():
    s = ""
    for r, w in ((120, "#d6b38a"), (104, "#fb923c"), (68, "#fbbf24"), (32, "#fef08a")):
        s += _c(140, 134, r, w)
    s += penunjuk(140, 20, 290, 24, "1") + penunjuk(196, 76, 306, 76, "2") + penunjuk(188, 134, 310, 132, "3") + penunjuk(150, 144, 300, 214, "4")
    return _svg(340, 264, s, "Penampang Bumi dengan empat lapisan bernomor 1 (paling luar) sampai 4 (paling dalam)")


def bayangan():
    s = _r(0, 190, 480, 4, "#6b7280", "none")
    for x, t, matahari, label in ((70, 1, (10, 130), "Keadaan P"), (270, 2, (250, 16), "Keadaan Q")):
        s += _c(matahari[0] + 12, matahari[1] + 8, 14, KUNING, "#d97706") + _r(x, 120, 8, 70, "#a16207")
        ujung = x + (150 if t == 1 else 32)
        s += _l(x + 8, 188, ujung, 188, "#111827", 7) + _l(matahari[0] + 20, matahari[1] + 12, ujung, 188, "#d97706", 1.4, "5 4")
        s += _t(x + 40, 218, label, weight=700)
    return _svg(480, 228, s, "Tongkat yang sama pada dua waktu: pada keadaan P bayangannya panjang, pada keadaan Q bayangannya pendek")


def piramida(label, alt="Piramida makanan"):
    n, s = len(label), ""
    cx = 50 + n * 52
    for i, t in enumerate(label):
        y = 14 + i * 50
        a, b = 40 + i * 52, 40 + (i + 1) * 52
        s += _p([(cx - a, y), (cx + a, y), (cx + b, y + 50), (cx - b, y + 50)], (UNGU, JINGGA, BIRU, HIJAU)[i % 4])
        s += _t(cx, y + 31, t, weight=700)
    return _svg(2 * cx, 28 + n * 50, s, alt)


def termometer(nilai):
    s = ""
    for i, (nama, v) in enumerate(nilai):
        x = 60 + i * 130
        s += _r(x - 9, 20, 18, 170, "#f9fafb") + _c(x, 204, 20, "#ef4444")
        h = v / 100 * 160
        s += _r(x - 5, 188 - h, 10, h + 8, "#ef4444", "none")
        for t in range(0, 101, 20):
            y = 188 - t * 1.6
            s += _l(x + 9, y, x + 17, y, INK, 1) + _t(x + 22, y + 4, t, "start", 12)
        s += _t(x, 246, nama, weight=700)
    return _svg(130 * len(nilai) + 20, 260, s, "Termometer (°C): " + ", ".join(f"{n} menunjukkan {v}" for n, v in nilai))
