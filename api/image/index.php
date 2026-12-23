<?php
$API_KEY = 'YOUR_API_KEY'; // <-- tulis API key Pollinations di sini

// Pemakaian: https://taraka.id/api/image/a%20cat%20in%20space
// Opsional : ?width=1024&height=768&seed=42

const MODEL      = 'black-forest-labs/flux.1-schnell'; // model dikunci
const UPSTREAM   = 'https://gen.pollinations.ai/image/';
const CACHE_DIR  = __DIR__ . '/cache';
const MAX_PROMPT = 1000; // panjang maksimum prompt (byte)

function fail(int $status, string $message): void
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo $message;
    exit;
}

function send_image(string $body, string $type): void
{
    header('Content-Type: ' . $type);
    header('Content-Length: ' . strlen($body));
    header('Cache-Control: public, max-age=31536000, immutable');
    header('X-Content-Type-Options: nosniff');
    echo $body;
    exit;
}

// Ambil prompt dari path setelah folder script, mis. /api/image/<prompt>
$path = explode('?', $_SERVER['REQUEST_URI'] ?? '', 2)[0];
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/';
$prompt = strncmp($path, $base, strlen($base)) === 0 ? substr($path, strlen($base)) : '';
$prompt = preg_replace('#^index\.php/?#', '', $prompt);
$prompt = rawurldecode($prompt);

// Cadangan bila rewrite tidak aktif: index.php?prompt=...
if ($prompt === '' && isset($_GET['prompt']) && is_string($_GET['prompt'])) {
    $prompt = $_GET['prompt'];
}
$prompt = trim(str_replace('/', ' ', $prompt));

if ($prompt === '') {
    fail(400, "Tulis prompt di URL, contoh: {$base}a%20cat%20in%20space");
}
if (strlen($prompt) > MAX_PROMPT) {
    fail(414, 'Prompt terlalu panjang.');
}

// Hanya parameter ini yang diteruskan; model tidak bisa diganti dari URL
$query = ['model' => MODEL];
foreach (['width' => 2048, 'height' => 2048, 'seed' => 2147483647] as $name => $max) {
    $value = $_GET[$name] ?? null;
    if (is_string($value) && ctype_digit($value)) {
        $query[$name] = min((int) $value, $max);
    }
}

// Cache: URL yang sama tidak membuat gambar (dan biaya) baru
$cacheFile = CACHE_DIR . '/' . hash('sha256', $prompt . '|' . http_build_query($query));
if (is_file($cacheFile)) {
    $body = file_get_contents($cacheFile);
    $info = $body !== false ? getimagesizefromstring($body) : false;
    if ($info !== false) {
        send_image($body, $info['mime']);
    }
}

if ($API_KEY === '' || $API_KEY === 'YOUR_API_KEY') {
    fail(500, 'API key belum diisi di index.php.');
}

set_time_limit(150);
$ch = curl_init(UPSTREAM . rawurlencode($prompt) . '?' . http_build_query($query));
curl_setopt_array($ch, [
    CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $API_KEY],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_CONNECTTIMEOUT => 15,
    CURLOPT_TIMEOUT        => 120,
]);
$body   = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$type   = (string) curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
$error  = curl_error($ch);

if ($body === false) {
    fail(502, 'Gagal menghubungi server gambar: ' . $error);
}
if ($status !== 200 || strncmp($type, 'image/', 6) !== 0) {
    fail($status >= 400 ? $status : 502, "Gagal membuat gambar (HTTP $status).");
}

// Simpan cache secara atomik; kalau folder tidak bisa ditulis, gambar tetap dikirim
if (is_dir(CACHE_DIR) || @mkdir(CACHE_DIR, 0755)) {
    $tmp = $cacheFile . '.' . uniqid('', true);
    if (@file_put_contents($tmp, $body) === strlen($body)) {
        @rename($tmp, $cacheFile);
    } else {
        @unlink($tmp);
    }
}

send_image($body, $type);
