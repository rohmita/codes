# JEV API untuk Agen AI

Panduan ini bisa diberikan langsung kepada agen AI (tempel di system prompt atau basis pengetahuan).

- **Alamat:** `https://taraka.id/api/jev.php`
- **Isi file di alamat itu:** `jev-api.php`
- **Token:** tidak dipakai (`allow_public = true`). Jika nanti diaktifkan, kirim header `X-API-Key: <token>`.

## 1. Instruksi untuk agen (salin ke system prompt)

```text
Kamu punya alat pengambil keputusan bernama JEV di https://taraka.id/api/jev.php.

KAPAN DIPAKAI
Pakai untuk keputusan yang jawabannya bisa dibatasi: memilih satu opsi, ya/tidak,
atau menilai pada skala. Contoh: klasifikasi pesan, moderasi, prioritas tiket,
memilih langkah berikutnya. Jangan dipakai untuk menulis teks bebas.

CARA MEMANGGIL
POST dengan body JSON:
{"state": "<situasi>", "questions": {"<nama>": {"type": "...", "instructions": "...", "criteria": ...}}}

Tipe pertanyaan:
- choice : criteria = objek {"kode": "penjelasan"}, minimal 2
- noul   : (ya/tidak) criteria = {"true": "kapan ya", "false": "kapan tidak"}
- score  : criteria = array dari tingkat terendah ke tertinggi

ATURAN
1. state berisi fakta yang relevan saja, maksimal 8000 karakter.
2. Jangan memasukkan kata sandi, API key, atau data pribadi yang tidak perlu ke state.
3. Buat opsi yang tidak tumpang tindih. Sediakan opsi "lainnya" bila perlu.
4. Gabungkan pertanyaan tentang situasi yang sama dalam satu panggilan (maksimal 16).
5. Baca hasil di results.<nama>.value, confidence, dan needs_review.
6. Jika needs_review = true, jangan bertindak otomatis. Minta keputusan manusia.
7. Untuk tindakan yang tidak bisa dibatalkan (hapus, blokir, bayar), minta
   persetujuan manusia walaupun confidence tinggi.
8. Jika ok = false, jangan mengarang hasil. Laporkan isi "error".
9. HTTP 429: tunggu 60 detik lalu coba sekali lagi. HTTP 502: coba sekali lagi.
   Selain itu jangan diulang tanpa memperbaiki permintaan.
```

## 2. Contoh permintaan dan balasan

```bash
curl https://taraka.id/api/jev.php \
  -H "Content-Type: application/json" \
  -d '{"state":"Pelanggan: saldo saya terpotong dua kali, tolong kembalikan hari ini!","questions":{"kategori":{"type":"choice","instructions":"Departemen mana yang menangani?","criteria":{"billing":"Pembayaran dan refund","teknis":"Bug atau error","lainnya":"Selain itu"}},"mendesak":{"type":"noul","instructions":"Harus segera ditangani?","criteria":{"true":"Ada kerugian uang","false":"Bisa antre"}},"urgensi":{"type":"score","instructions":"Seberapa mendesak?","criteria":["Rendah","Sedang","Tinggi","Kritis"]}}}'
```

Balasan asli dari server untuk permintaan di atas (24 Desember 2026, bidang `probabilities`, `data`, dan lainnya dipersingkat):

```json
{
  "ok": true,
  "answer": "billing",
  "confidence": 100,
  "needs_review": false,
  "results": {
    "kategori": { "type": "choice", "value": "billing", "label": "Pembayaran dan refund", "confidence": 100, "needs_review": false },
    "mendesak": { "type": "noul", "value": true, "label": "Ada kerugian uang", "confidence": 94, "needs_review": false },
    "urgensi":  { "type": "score", "value": 2.36, "label": "Tinggi", "confidence": 64, "needs_review": true }
  }
}
```

Untuk `score`, `value` adalah posisi pada skala yang dihitung dari 0 dan bisa pecahan: 2.36 berarti di antara `Tinggi` (2) dan `Kritis` (3). `label` adalah tingkat dengan probabilitas tertinggi.

## 3. Agen yang hanya bisa membuka URL

Pakai GET. Semua nilai harus di-URL-encode.

```
https://taraka.id/api/jev.php?state=Barang+saya+rusak&choices=komplain,pujian,pertanyaan
https://taraka.id/api/jev.php?state=Beli+followers+murah&type=noul&q=Apakah+ini+spam%3F
https://taraka.id/api/jev.php?state=Server+mati+total&levels=Rendah,Sedang,Tinggi,Kritis
```

## 4. Definisi alat (function calling)

Format Claude (`tools`):

```json
{
  "name": "jev_decide",
  "description": "Ambil keputusan terstruktur (pilihan, ya/tidak, skala) atas suatu situasi. Jika needs_review true, serahkan ke manusia.",
  "input_schema": {
    "type": "object",
    "properties": {
      "state": { "type": "string", "description": "Fakta situasi yang akan dinilai" },
      "questions": {
        "type": "object",
        "description": "Kunci = nama keputusan",
        "additionalProperties": {
          "type": "object",
          "properties": {
            "type": { "type": "string", "enum": ["choice", "noul", "score"] },
            "instructions": { "type": "string" },
            "criteria": { "description": "choice: objek kode->penjelasan; noul: objek true/false; score: array terendah->tertinggi" }
          },
          "required": ["type", "instructions", "criteria"]
        }
      }
    },
    "required": ["state", "questions"]
  }
}
```

Format OpenAI: bungkus sebagai `{"type":"function","function":{...}}` dan ganti nama `input_schema` menjadi `parameters`.

## 5. Pelaksana alat (Python)

Fungsi ini dijalankan saat agen memanggil `jev_decide`.

```python
import os
import time
import requests

JEV_URL = "https://taraka.id/api/jev.php"


def jev_decide(state, questions):
    headers = {}
    if os.getenv("JEV_TOKEN"):
        headers["X-API-Key"] = os.environ["JEV_TOKEN"]

    for attempt in (1, 2):
        try:
            r = requests.post(JEV_URL, json={"state": state, "questions": questions},
                              headers=headers, timeout=30)
            data = r.json()
        except (requests.RequestException, ValueError) as e:
            return {"ok": False, "error": f"JEV tidak bisa dihubungi: {e}"}
        if attempt == 1 and r.status_code in (429, 502):
            time.sleep(60 if r.status_code == 429 else 2)
            continue
        break

    if not data.get("ok"):
        return {"ok": False, "error": data.get("error", f"HTTP {r.status_code}")}
    return {"ok": True, "results": data["results"]}  # ringkas, hemat token
```

Contoh pemakaian:

```python
hasil = jev_decide(
    "Komentar: DM saya untuk followers murah",
    {"spam": {"type": "noul", "instructions": "Apakah ini spam?",
              "criteria": {"true": "Promosi", "false": "Komentar wajar"}}},
)
if not hasil["ok"] or hasil["results"]["spam"]["needs_review"]:
    print("Serahkan ke manusia")
elif hasil["results"]["spam"]["value"]:
    print("Tandai sebagai spam")
else:
    print("Lolos")
```

## 6. Cek cepat

Buka `https://taraka.id/api/jev.php` tanpa parameter. Jawaban yang benar berupa JSON berisi `"service":"JEV API"`.
