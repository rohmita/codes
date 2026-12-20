# TARAKA API Gateway (OpenAI-compatible → OpenRouter)

## Pemasangan
Unggah isi folder `api/v1/` (`index.php` dan `.htaccess`) ke `taraka.id/api/v1/`.
Edit bagian **KONFIGURASI OPENROUTER** di atas `index.php` (URL, API key, model).

- Base URL : `https://taraka.id/api/v1`
- API key  : `TARAKA`
- Model    : `fast` / `slow`

Jika mod_rewrite tidak aktif, gunakan `https://taraka.id/api/v1/index.php/chat/completions`.
Untuk Nginx: `location /api/v1/ { try_files $uri /api/v1/index.php?$query_string; }`

## Contoh
```bash
curl https://taraka.id/api/v1/chat/completions \
  -H "Authorization: Bearer TARAKA" -H "Content-Type: application/json" \
  -d '{"model":"fast","messages":[{"role":"user","content":"Halo"}]}'
```

```python
from openai import OpenAI
client = OpenAI(base_url="https://taraka.id/api/v1", api_key="TARAKA")
r = client.chat.completions.create(model="slow", messages=[{"role":"user","content":"Halo"}])
print(r.choices[0].message.content)
```

---

# TARAKA API Gateway (Anthropic-compatible → OpenRouter)

## Pemasangan
Unggah isi folder `api/anthropic/v1/` (`index.php` **dan** `.htaccess`) ke `taraka.id/api/anthropic/v1/`.
Edit bagian **KONFIGURASI OPENROUTER** di atas `index.php`.

- Base URL : `https://taraka.id/api/anthropic` (SDK menambahkan `/v1/messages` sendiri)
- API key  : `TARAKA` (header `x-api-key`, atau `Authorization: Bearer`)
- Model    : `fast` / `slow` (atur `$FALLBACK_MODEL` agar nama model lain, mis. dari Claude Code, tetap diterima)

Gateway menerjemahkan format Anthropic Messages ↔ OpenAI Chat Completions: system prompt, gambar,
PDF, tools (`tool_use`/`tool_result`), `tool_choice`, `stop_sequences`, thinking, dan streaming SSE.
`/v1/messages/count_tokens` hanya memberi perkiraan (± 4 karakter per token).

## Contoh
```bash
curl https://taraka.id/api/anthropic/v1/messages \
  -H "x-api-key: TARAKA" -H "anthropic-version: 2023-06-01" -H "Content-Type: application/json" \
  -d '{"model":"fast","max_tokens":512,"messages":[{"role":"user","content":"Halo"}]}'
```

```python
import anthropic
client = anthropic.Anthropic(base_url="https://taraka.id/api/anthropic", api_key="TARAKA")
r = client.messages.create(model="slow", max_tokens=512, messages=[{"role":"user","content":"Halo"}])
print(r.content[0].text)
```

Claude Code (set `$FALLBACK_MODEL = 'slow'` dulu):
```bash
ANTHROPIC_BASE_URL=https://taraka.id/api/anthropic ANTHROPIC_AUTH_TOKEN=TARAKA ANTHROPIC_MODEL=slow ANTHROPIC_SMALL_FAST_MODEL=fast claude
```
