# Panduan JEV API

Satu file PHP (`jev-api.php`) yang menjadi perantara antara aplikasi, web, atau game Anda dengan JEV (Sumopod System One). API key Sumopod hanya tersimpan di server.

```
Aplikasi / Web / Game  ──(token aplikasi)──>  jev-api.php  ──(API key)──>  Sumopod JEV
```

## 1. Pemasangan

1. Buka `jev-api.php`, isi dua hal di bagian **KONFIGURASI**:

   ```php
   'api_key'       => getenv('JEV_API_KEY') ?: 'sk-KEY-SUMOPOD-ANDA',
   'access_tokens' => ['token-acak-buatan-anda'],
   ```

   Token acak bisa dibuat dengan:

   ```bash
   php -r "echo bin2hex(random_bytes(24)), PHP_EOL;"
   ```

2. Unggah ke hosting PHP **7.4 atau lebih baru** yang ekstensi **cURL**-nya aktif. Gunakan **HTTPS**.
3. Buka `https://domainanda.com/jev-api.php` di browser. Jika muncul `"ok":true`, file sudah jalan.

> Jangan menyimpan file yang sudah berisi API key ke GitHub publik, dan jangan membuat salinan berakhiran `.bak` atau `.txt` di server (isinya akan terbaca orang).

### Pengaturan lain

| Kunci | Fungsi | Bawaan |
|---|---|---|
| `allow_public` | `true` = tanpa token | `false` |
| `allowed_origins` | Domain web yang boleh memanggil dari browser | `['*']` |
| `rate_limit_per_minute` | Batas panggilan per IP (0 = tanpa batas) | `60` |
| `max_state_chars` | Panjang maksimal `state` | `8000` |
| `max_questions` | Jumlah pertanyaan per panggilan | `16` |
| `review_threshold` | Keyakinan di bawah ini → `needs_review: true` | `75` |
| `model` | Model JEV (pemanggil tidak bisa menggantinya) | `jev-1.14.0` |

## 2. Konsep

Anda mengirim **state** (situasi) dan **pertanyaan**. JEV memilih jawabannya.

| Tipe | Untuk | Nilai jawaban |
|---|---|---|
| `choice` | memilih satu dari beberapa opsi | kode opsi, mis. `"defend"` |
| `noul` | ya / tidak | `true` / `false` |
| `score` | menilai pada skala berurutan | angka dari JEV, nama tingkatnya ada di `label` |

## 3. Cara memanggil

Bisa `GET` (parameter URL), `POST` form, atau `POST` JSON.

**Token**, pilih salah satu:

- Header `X-API-Key: TOKEN` (disarankan)
- Header `Authorization: Bearer TOKEN` (sebagian hosting Apache membuang header ini)
- Parameter `token=TOKEN` (paling mudah, tetapi token ikut tercatat di log server)

### A. Pilihan cepat (`choices`)

```
jev-api.php?token=TOKEN&state=HP+tinggal+10,+dikepung+3+musuh&choices=serang,bertahan,lari
```

Opsi boleh diberi penjelasan: `choices=billing:Masalah pembayaran,teknis:Bug aplikasi`

Penjelasan tidak boleh mengandung koma. Jika perlu koma, pakai `questions` (cara E).

### B. Ya / tidak (`type=noul`)

```
jev-api.php?token=TOKEN&state=Beli+followers+murah&type=noul&q=Apakah+ini+spam?
```

### C. Skala (`levels`, urut dari terendah)

```
jev-api.php?token=TOKEN&state=Server+mati+total&levels=Rendah,Sedang,Tinggi,Kritis&q=Seberapa+mendesak?
```

### D. Preset

Preset yang tersedia: `moderation`, `support`, `game_npc`. Tambah sendiri di bagian `$PRESETS`.

```bash
curl https://domainanda.com/jev-api.php \
  -H "X-API-Key: TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"preset":"game_npc","state":{"hp":10,"musuh":3,"amunisi":0}}'
```

`state` boleh berupa teks atau objek JSON.

### E. Pertanyaan bebas (`questions`)

```json
{
  "state": "Kartu saya terpotong dua kali, tolong kembalikan hari ini!",
  "questions": {
    "kategori": {
      "type": "choice",
      "instructions": "Departemen mana yang menangani?",
      "criteria": { "billing": "Pembayaran dan refund", "teknis": "Bug atau error" }
    },
    "mendesak": {
      "type": "noul",
      "instructions": "Apakah harus segera ditangani?",
      "criteria": { "true": "Ada kerugian uang", "false": "Bisa antre" }
    },
    "urgensi": {
      "type": "score",
      "instructions": "Seberapa mendesak?",
      "criteria": ["Rendah", "Sedang", "Tinggi", "Kritis"]
    }
  }
}
```

Jika lebih dari satu cara dikirim sekaligus, urutan yang dipakai: `questions`, `preset`, `choices`, `levels`, `type=noul`.

## 4. Balasan

Tambahkan `format=` untuk memilih bentuk balasan.

### Bawaan (JSON ringkas)

Contoh bentuk (angkanya ilustrasi):

```json
{
  "ok": true,
  "answer": "billing",
  "confidence": 93.5,
  "needs_review": false,
  "results": {
    "kategori": {
      "type": "choice",
      "value": "billing",
      "label": "Pembayaran dan refund",
      "confidence": 93.5,
      "needs_review": false,
      "probabilities": { "billing": 93.5, "teknis": 6.5 }
    }
  },
  "latency_ms": 420,
  "model": "jev-1.14.0",
  "data": { "...": "balasan asli JEV" }
}
```

`answer`, `confidence`, dan `needs_review` di bagian atas adalah milik **pertanyaan pertama**. Untuk pertanyaan lain, baca `results.nama_pertanyaan.value`.

### `format=text`

Hanya jawaban pertama sebagai teks polos, misalnya `bertahan` atau `true`. Paling mudah untuk game. Jika gagal, balasannya tetap JSON dan status HTTP bukan 200, jadi **selalu cek status HTTP**.

### `format=raw`

Balasan JEV diteruskan apa adanya.

## 5. Contoh per platform

Ganti `domainanda.com` dan `TOKEN`.

### JavaScript (web)

```javascript
async function jev(state, choices) {
  const res = await fetch("https://domainanda.com/jev-api.php", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": "TOKEN" },
    body: JSON.stringify({ state, choices }),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error);
  return json;
}

const hasil = await jev("Pemain diam 5 menit", ["beri_petunjuk", "tunggu"]);
console.log(hasil.answer, hasil.confidence);
```

### PHP (aplikasi lain)

```php
$ch = curl_init('https://domainanda.com/jev-api.php');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => ['Content-Type: application/json', 'X-API-Key: TOKEN'],
    CURLOPT_POSTFIELDS     => json_encode(['state' => 'Komentar: DM saya untuk followers murah', 'preset' => 'moderation']),
]);
$hasil = json_decode(curl_exec($ch), true);
echo $hasil['results']['action']['value'] ?? 'gagal';
```

### Python

```python
import requests

r = requests.post(
    "https://domainanda.com/jev-api.php",
    headers={"X-API-Key": "TOKEN"},
    json={"state": "Server mati total", "levels": ["Rendah", "Sedang", "Tinggi"]},
    timeout=30,
)
r.raise_for_status()
hasil = r.json()
print(hasil["results"]["decision"]["label"], hasil["confidence"])
```

### Unity (C#)

```csharp
using System.Collections;
using UnityEngine;
using UnityEngine.Networking;

public class JevClient : MonoBehaviour
{
    const string Url = "https://domainanda.com/jev-api.php";
    const string Token = "TOKEN";

    public IEnumerator Ask(string state, string choices, System.Action<string> onAnswer)
    {
        var form = new WWWForm();
        form.AddField("state", state);
        form.AddField("choices", choices);   // "serang,bertahan,lari"
        form.AddField("format", "text");

        using var req = UnityWebRequest.Post(Url, form);
        req.SetRequestHeader("X-API-Key", Token);
        yield return req.SendWebRequest();

        if (req.result == UnityWebRequest.Result.Success)
            onAnswer(req.downloadHandler.text);
        else
            Debug.LogWarning(req.downloadHandler.text);
    }
}
```

Pemakaian: `StartCoroutine(Ask("HP rendah", "serang,lari", jawab => Debug.Log(jawab)));`

### Godot 4 (GDScript)

```gdscript
extends Node

func ask(state: String, choices: Array) -> String:
    var http := HTTPRequest.new()
    add_child(http)
    var headers := ["Content-Type: application/json", "X-API-Key: TOKEN"]
    var body := JSON.stringify({"state": state, "choices": choices, "format": "text"})
    var err := http.request("https://domainanda.com/jev-api.php", headers, HTTPClient.METHOD_POST, body)
    if err != OK:
        http.queue_free()
        return ""
    var res = await http.request_completed
    http.queue_free()
    if res[0] != HTTPRequest.RESULT_SUCCESS or res[1] != 200:
        return ""
    return res[3].get_string_from_utf8()
```

Pemakaian: `var aksi = await ask("HP rendah", ["serang", "lari"])`

### Roblox (Script di server)

Aktifkan dulu **Game Settings → Security → Allow HTTP Requests**.

```lua
local HttpService = game:GetService("HttpService")

local function ask(state, choices)
    local ok, res = pcall(HttpService.RequestAsync, HttpService, {
        Url = "https://domainanda.com/jev-api.php",
        Method = "POST",
        Headers = { ["Content-Type"] = "application/json", ["X-API-Key"] = "TOKEN" },
        Body = HttpService:JSONEncode({ state = state, choices = choices, format = "text" }),
    })
    if ok and res.Success then
        return res.Body
    end
    return nil
end

print(ask("Pemain menyerang penjaga", { "serang", "kabur" }))
```

## 6. Kode error

Bentuknya selalu `{"ok":false,"code":"...","error":"penjelasan"}`.

| HTTP | `code` | Arti / solusi |
|---|---|---|
| 400 | `invalid_json`, `invalid_state`, `invalid_encoding` | Periksa data yang dikirim |
| 400 | `missing_questions`, `invalid_question`, `too_many_questions`, `unknown_preset` | Periksa pertanyaan |
| 401 | `unauthorized` | Token salah atau tidak terkirim |
| 403 | `origin_not_allowed` | Tambahkan domain web ke `allowed_origins` |
| 405 | `method_not_allowed` | Gunakan GET atau POST |
| 413 | `state_too_long`, `body_too_large` | Perpendek data |
| 429 | `rate_limited` | Tunggu satu menit |
| 500 | `not_configured`, `curl_missing` | Lengkapi konfigurasi / aktifkan cURL |
| 502 | `upstream_unreachable`, `upstream_error`, `unexpected_response` | Masalah di Sumopod: cek `upstream_status`, saldo, key, dan error log hosting |

## 7. Keamanan

- **Token di dalam web atau game bisa dibongkar pengguna.** API key Sumopod tetap aman, tetapi token yang bocor bisa dipakai untuk menghabiskan kredit Anda.
- Untuk aplikasi publik, panggil `jev-api.php` dari server Anda sendiri (yang sudah memeriksa login pengguna), bukan langsung dari browser atau game.
- Jika harus langsung: pakai token berbeda per aplikasi, kecilkan `rate_limit_per_minute`, dan pantau pemakaian di dashboard Sumopod.
- `allowed_origins` hanya membatasi **browser**. Program seperti curl tetap bisa memanggil jika punya token.
- Batas per IP disimpan di folder sementara server. Di balik Cloudflare atau proxy, semua pengguna bisa terhitung sebagai satu IP, jadi naikkan batasnya.
