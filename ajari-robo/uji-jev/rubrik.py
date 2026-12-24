"""Rubrik v1 (diuji lengkap) dan v2 (gagasan harus eksplisit). Jangan diubah tanpa menaikkan versi."""
VERSI = "v1"
MUTU = ["Tidak relevan atau kosong", "Hanya menyebut fakta atau istilah", "Menjelaskan sebagian cara kerja", "Menjelaskan cara kerja beserta sebab atau akibatnya"]

def _noul(g):
    return {"type": "noul", "instructions": "Apakah penjelasan siswa memuat gagasan ini? " + g,
            "criteria": {"true": "Gagasan dinyatakan atau jelas tersirat dalam kata-kata siswa", "false": "Gagasan tidak dinyatakan"}}

def _noul_v2(g):
    return {"type": "noul", "instructions": "Apakah siswa MENULISKAN SENDIRI gagasan ini? Nilai hanya kata-kata siswa, jangan menyimpulkan dari situasi atau dari gagasan lain. Gagasan: " + g,
            "criteria": {"true": "Ada bagian kalimat siswa yang menyatakan gagasan ini, boleh dengan kata lain atau perumpamaan",
                         "false": "Tidak dinyatakan, hanya bisa disimpulkan pembaca, atau hanya deretan istilah tanpa kalimat"}}

BAB = {
 "bias": {
  "situasi": "Robo dilatih memilah sampah hanya dengan foto dari satu kantin, lalu salah memilah sampah dari tempat lain. Siswa diminta menjelaskan mengapa Robo salah dan apa yang harus dilakukan.",
  "gagasan": {
   "ragam": "Data latih perlu beragam atau mewakili banyak tempat dan kondisi",
   "sebab": "Robo salah karena data latihnya terbatas, tidak lengkap, atau berat sebelah",
   "tindakan": "Data latih perlu ditambah, diganti, atau diseimbangkan"},
  "miskonsepsi": {
   "tidak_ada": "Tidak ada miskonsepsi, walaupun penjelasan mungkin belum lengkap",
   "jumlah_saja": "Mengira jumlah data yang banyak saja sudah cukup, tanpa peduli ragamnya",
   "seperti_manusia": "Mengira AI punya perasaan, niat, atau pikiran seperti manusia",
   "pasti_benar": "Mengira AI selalu benar, objektif, atau tidak mungkin bias",
   "tidak_dinilai": "Kosong, di luar topik, atau tidak bisa dinilai"}},
 "halusinasi": {
  "situasi": "Robo menulis kalimat yang lancar tentang sekolah, tetapi isinya ternyata salah. Siswa diminta menjelaskan mengapa Robo bisa mengarang dan apa yang harus dilakukan pembaca.",
  "gagasan": {
   "pola": "AI menyusun kalimat dengan menebak kata berikutnya atau meniru pola dari data",
   "wajar_salah": "Kalimat yang lancar atau meyakinkan belum tentu benar",
   "periksa": "Jawaban AI perlu diperiksa ke sumber lain"},
  "miskonsepsi": {
   "tidak_ada": "Tidak ada miskonsepsi, walaupun penjelasan mungkin belum lengkap",
   "seperti_manusia": "Mengira AI sengaja berbohong atau punya niat, perasaan, atau pikiran seperti manusia",
   "pasti_benar": "Mengira jawaban AI pasti benar atau selalu diambil dari fakta",
   "rusak_saja": "Mengira AI mengarang hanya karena rusak, kena virus, atau sinyal jelek",
   "tidak_dinilai": "Kosong, di luar topik, atau tidak bisa dinilai"}}}

def permintaan(bab, teks, versi=VERSI):
    b = BAB[bab]
    q = {k: (_noul_v2 if versi == "v2" else _noul)(v) for k, v in b["gagasan"].items()}
    q["miskonsepsi"] = {"type": "choice", "instructions": "Miskonsepsi utama apa yang tampak pada penjelasan siswa?", "criteria": b["miskonsepsi"]}
    q["mutu"] = {"type": "score", "instructions": "Seberapa baik penjelasan siswa?", "criteria": MUTU}
    return {"state": b["situasi"] + '\nPenjelasan siswa: "' + teks + '"', "questions": q}
