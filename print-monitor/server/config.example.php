<?php
// Salin file ini menjadi config.php, lalu ganti token di bawah.
// Token harus SAMA dengan yang ada di config.ini pada PC printer.
// Buat token acak di PC:
//   python -c "import secrets; print(secrets.token_urlsafe(32))"
return [
    'token' => 'GANTI_TOKEN_INI',
];
