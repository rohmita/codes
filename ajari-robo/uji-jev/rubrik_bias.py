"""Calon rubrik v3 untuk bab bias. baca() mengubah hasil JEV menjadi gagasan ya/tidak."""
import rubrik
NETRAL = "Robo dilatih memilah sampah dengan foto. Di tempat baru, Robo banyak salah memilah. Siswa diminta menjelaskan mengapa itu terjadi dan apa yang harus dilakukan."
MIS = rubrik.BAB["bias"]["miskonsepsi"]; GAG = rubrik.BAB["bias"]["gagasan"]
HANYA = " Nilai hanya kata-kata siswa, jangan menyimpulkan."
def _ch(i, c): return {"type": "choice", "instructions": i + HANYA, "criteria": c}
def _tiga(g): return _ch("Apakah siswa menuliskan gagasan ini? Gagasan: " + g, {
    "tertulis": "Kalimat siswa menyatakan gagasan ini, boleh dengan kata lain atau perumpamaan",
    "disimpulkan": "Siswa tidak menyatakannya; pembaca hanya bisa menebaknya dari gagasan lain",
    "tidak_ada": "Tidak dinyatakan, atau hanya deretan istilah tanpa kalimat"})
ISI = {
 "ragam": _ch("Apa yang siswa tulis tentang contoh seperti apa yang SEHARUSNYA dipakai?", {
    "beragam": "Contoh seharusnya bermacam-macam: menyebut kata seperti beragam, berbeda, lengkap, mewakili, atau menyebut beberapa tempat atau kondisi yang perlu ada",
    "satu_jenis": "Hanya menyebut satu jenis contoh atau penyeimbangan, tanpa meminta keragaman",
    "jumlah": "Hanya mementingkan jumlah data",
    "tidak_ditulis": "Tidak menulis seperti apa contoh yang seharusnya, atau hanya deretan istilah tanpa kalimat"}),
 "sebab": _ch("Apa yang siswa tulis sebagai PENYEBAB Robo salah?", {
    "data_terbatas": "Contoh yang dipelajari Robo terbatas, tidak lengkap, sejenis, atau timpang; boleh lewat perumpamaan",
    "jumlah": "Jumlah datanya kurang banyak, tanpa menyebut jenisnya",
    "penyebab_lain": "Penyebab lain, misalnya perasaan Robo atau kesalahan orang",
    "tidak_ditulis": "Tidak menulis penyebab; hanya memberi saran, pendapat umum, atau deretan istilah tanpa kalimat"}),
 "tindakan": _ch("Tindakan apa yang siswa SURUH atau SARANKAN?", {
    "ubah_data": "Menyuruh menambah, mengganti, mengurangi, mengumpulkan, atau menyeimbangkan data, foto, atau contoh",
    "tindakan_lain": "Menyarankan tindakan lain yang bukan tentang data",
    "tidak_ditulis": "Tidak menyuruh melakukan apa pun; hanya menjelaskan penyebab, menyebut ciri data yang baik, atau deretan istilah tanpa kalimat"})}
YA = {"ragam": "beragam", "sebab": "data_terbatas", "tindakan": "ubah_data"}
BENTUK = {"type": "choice", "instructions": "Bagaimana bentuk tulisan siswa?", "criteria": {
    "kalimat": "Kalimat atau ungkapan yang menyampaikan maksud, walaupun pendek, tidak baku, atau salah ketik",
    "deretan_istilah": "Hanya deretan kata kunci atau istilah lepas yang tidak membentuk pernyataan",
    "tak_bermakna": "Huruf acak atau kosong"}}
def permintaan(teks, versi):
    if versi == "v2": return rubrik.permintaan("bias", teks, "v2")
    r = rubrik.permintaan("bias", teks, "v2"); q = r["questions"]
    if versi == "B": q.update({k: _tiga(g) for k, g in GAG.items()})
    if versi in ("C", "D"): q.update(ISI)
    if versi == "D": q["bentuk"] = BENTUK
    return {"state": NETRAL + '\nPenjelasan siswa: "' + teks + '"', "questions": q}
def baca(h, versi):
    if versi == "B": return {k: h[k]["value"] == "tertulis" for k in GAG}
    if versi == "D" and h["bentuk"]["value"] != "kalimat": return dict.fromkeys(GAG, False)
    if versi in ("C", "D"): return {k: h[k]["value"] == YA[k] for k in GAG}
    return {k: h[k]["value"] for k in GAG}
def baca_mis(h, versi):
    return "tidak_dinilai" if versi == "D" and h["bentuk"]["value"] != "kalimat" else h["miskonsepsi"]["value"]
