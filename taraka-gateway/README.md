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
