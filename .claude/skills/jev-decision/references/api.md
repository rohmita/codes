# API gerbang JEV

`POST https://taraka.id/api/jev.php` dengan body JSON. `GET` dengan parameter URL juga diterima.

```json
{
  "state": "teks atau objek JSON",
  "questions": {
    "jenis": {"type": "choice", "instructions": "...", "criteria": {"a": "arti a", "b": "arti b"}},
    "mendesak": {"type": "noul", "instructions": "...", "criteria": {"true": "...", "false": "..."}},
    "emosi": {"type": "score", "instructions": "...", "criteria": ["rendah", "sedang", "tinggi"]}
  }
}
```

Pintasan tanpa `questions`: `preset`, `choices=a,b,c` + `q`, `levels=rendah,tinggi` + `q`, atau `type=noul&q=...`. `format=text` mengembalikan nilai pertama saja.

Balasan:

```json
{
  "ok": true,
  "answer": "a",
  "confidence": 96,
  "needs_review": false,
  "results": {"jenis": {"type": "choice", "value": "a", "label": "arti a", "confidence": 96, "needs_review": false, "probabilities": {}}},
  "latency_ms": 531
}
```

`answer`, `confidence`, dan `needs_review` milik pertanyaan pertama. Galat berbentuk `{"ok": false, "code": "...", "error": "..."}`.

## Batas

- 60 permintaan per menit per alamat IP. Semua aplikasi di satu server berbagi batas ini.
- `state` maksimal 8000 karakter, 16 pertanyaan per panggilan.
- Waktu jawab biasanya sekitar 1 detik, pernah hampir 8 detik. Pakai batas waktu minimal 10 detik.

## Dari browser

Kirim `Content-Type: text/plain` berisi JSON agar browser tidak melakukan preflight CORS:

```js
const res = await fetch('https://taraka.id/api/jev.php', {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain' },
  body: JSON.stringify({ state, questions }),
  signal: AbortSignal.timeout(15000),
});
const data = await res.json();
if (!data.ok) throw new Error(data.error);
```

Selalu siapkan jalur cadangan bila panggilan gagal, dan kirim ke manusia bila `needs_review` bernilai `true`.
