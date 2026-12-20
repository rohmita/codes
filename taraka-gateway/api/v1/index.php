<?php
/**
 * TARAKA API Gateway (OpenAI-compatible) -> OpenRouter
 *
 * Lokasi file : https://taraka.id/api/v1/index.php
 * Base URL    : https://taraka.id/api/v1
 *
 * Endpoint:
 *   GET  /api/v1/models
 *   GET  /api/v1/models/{model}
 *   POST /api/v1/chat/completions   (mendukung "stream": true)
 *   POST /api/v1/completions        (legacy)
 *
 * Auth   : Authorization: Bearer TARAKA
 * Model  : "fast" atau "slow"
 */

// =====================================================================
//  KONFIGURASI OPENROUTER  (ubah di sini)
// =====================================================================
$OPENROUTER_URL     = 'https://openrouter.ai/api/v1';
$OPENROUTER_API_KEY = 'sk-or-v1-GANTI_DENGAN_API_KEY_OPENROUTER_ANDA';

// Pemetaan model gateway -> model OpenRouter
$MODELS = [
    'fast' => 'google/gemini-2.5-flash',
    'slow' => 'anthropic/claude-sonnet-4.5',
];

// =====================================================================
//  KONFIGURASI GATEWAY
// =====================================================================
$GATEWAY_API_KEY = 'TARAKA';            // API key yang dipakai klien
$APP_REFERER     = 'https://taraka.id'; // dikirim ke OpenRouter (opsional)
$APP_TITLE       = 'TARAKA Gateway';    // dikirim ke OpenRouter (opsional)
$TIMEOUT         = 300;                 // detik
$HIDE_UPSTREAM   = true;                // true = field "model" di respons diganti "fast"/"slow"

// =====================================================================
//  JANGAN UBAH DI BAWAH INI KECUALI PERLU
// =====================================================================

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Authorization, Content-Type, X-Api-Key');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ---------- Helper ----------
function send_json($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function send_error(string $message, int $status = 400, string $type = 'invalid_request_error', ?string $code = null): void
{
    send_json(['error' => [
        'message' => $message,
        'type'    => $type,
        'param'   => null,
        'code'    => $code,
    ]], $status);
}

function get_route(): string
{
    // 1) PATH_INFO: /api/v1/index.php/chat/completions
    if (!empty($_SERVER['PATH_INFO'])) {
        return '/' . trim($_SERVER['PATH_INFO'], '/');
    }
    // 2) Query ?route=chat/completions (cadangan bila rewrite tidak aktif)
    if (!empty($_GET['route'])) {
        return '/' . trim($_GET['route'], '/');
    }
    // 3) URL rewrite: /api/v1/chat/completions
    $uri  = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
    if ($base !== '' && strpos($uri, $base) === 0) {
        $uri = substr($uri, strlen($base));
    }
    $uri = preg_replace('#^/index\.php#', '', $uri);
    return '/' . trim($uri, '/');
}

function get_client_key(): string
{
    $auth = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';
    if ($auth === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower($k) === 'authorization') { $auth = $v; break; }
        }
    }
    if (preg_match('/^\s*Bearer\s+(.+)$/i', $auth, $m)) {
        return trim($m[1]);
    }
    return trim($_SERVER['HTTP_X_API_KEY'] ?? '');
}

function model_object(string $id): array
{
    return [
        'id'       => $id,
        'object'   => 'model',
        'created'  => 1700000000,
        'owned_by' => 'taraka',
    ];
}

// ---------- Autentikasi ----------
if (!hash_equals($GATEWAY_API_KEY, get_client_key())) {
    send_error('Invalid API key. Gunakan header "Authorization: Bearer <API_KEY>".', 401, 'invalid_request_error', 'invalid_api_key');
}

// ---------- Routing ----------
$route = get_route();

// GET /models
if ($method === 'GET' && $route === '/models') {
    send_json([
        'object' => 'list',
        'data'   => array_map('model_object', array_keys($MODELS)),
    ]);
}

// GET /models/{id}
if ($method === 'GET' && preg_match('#^/models/([^/]+)$#', $route, $m)) {
    $id = urldecode($m[1]);
    if (!isset($MODELS[$id])) {
        send_error("The model '$id' does not exist", 404, 'invalid_request_error', 'model_not_found');
    }
    send_json(model_object($id));
}

// POST /chat/completions atau /completions
if ($method === 'POST' && in_array($route, ['/chat/completions', '/completions'], true)) {
    $raw  = file_get_contents('php://input');
    $body = json_decode($raw, true);
    if (!is_array($body)) {
        send_error('Request body harus JSON yang valid.');
    }

    $alias = $body['model'] ?? '';
    if (!is_string($alias) || !isset($MODELS[$alias])) {
        send_error('Model tidak dikenal. Gunakan salah satu: ' . implode(', ', array_keys($MODELS)) . '.', 400, 'invalid_request_error', 'model_not_found');
    }
    if ($route === '/chat/completions' && empty($body['messages'])) {
        send_error("Field 'messages' wajib diisi.");
    }

    $body['model'] = $MODELS[$alias];
    $stream        = !empty($body['stream']);

    proxy_request(
        rtrim($OPENROUTER_URL, '/') . $route,
        $body,
        $stream,
        $HIDE_UPSTREAM ? $alias : null
    );
    exit;
}

send_error("Endpoint tidak ditemukan: $method $route", 404, 'invalid_request_error', 'not_found');


// =====================================================================
//  Proxy ke OpenRouter
// =====================================================================
function proxy_request(string $url, array $body, bool $stream, ?string $alias): void
{
    global $OPENROUTER_API_KEY, $APP_REFERER, $APP_TITLE, $TIMEOUT;

    $headers = [
        'Authorization: Bearer ' . $OPENROUTER_API_KEY,
        'Content-Type: application/json',
        'HTTP-Referer: ' . $APP_REFERER,
        'X-Title: ' . $APP_TITLE,
    ];

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_TIMEOUT        => $TIMEOUT,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);

    // ---------- Non-streaming ----------
    if (!$stream) {
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        $resp   = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err    = curl_error($ch);
        curl_close($ch);

        if ($resp === false) {
            send_error('Gagal menghubungi upstream: ' . $err, 502, 'api_error', 'upstream_error');
        }

        $data = json_decode($resp, true);
        if (is_array($data)) {
            if ($alias !== null && isset($data['model'])) {
                $data['model'] = $alias;
            }
            send_json($data, $status ?: 502);
        }
        // Bukan JSON: teruskan apa adanya
        http_response_code($status ?: 502);
        header('Content-Type: application/json; charset=utf-8');
        echo $resp;
        return;
    }

    // ---------- Streaming (SSE) ----------
    @set_time_limit(0);
    @ini_set('zlib.output_compression', '0');
    @ini_set('output_buffering', '0');
    if (function_exists('apache_setenv')) {
        @apache_setenv('no-gzip', '1');
    }
    while (ob_get_level() > 0) {
        ob_end_flush();
    }
    ob_implicit_flush(true);

    $status      = 0;
    $headersSent = false;
    $buffer      = '';
    $isError     = false;

    curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $line) use (&$status) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
            $status = (int) $m[1];
        }
        return strlen($line);
    });

    curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, $chunk) use (&$status, &$headersSent, &$buffer, &$isError, $alias) {
        if (!$headersSent) {
            $headersSent = true;
            if ($status !== 200) {
                // Upstream error: teruskan sebagai JSON biasa
                $isError = true;
                http_response_code($status ?: 502);
                header('Content-Type: application/json; charset=utf-8');
            } else {
                http_response_code(200);
                header('Content-Type: text/event-stream; charset=utf-8');
                header('Cache-Control: no-cache');
                header('Connection: keep-alive');
                header('X-Accel-Buffering: no');
            }
        }

        if ($isError) {
            echo $chunk;
            flush();
            return strlen($chunk);
        }

        // Proses per baris agar field "model" bisa diganti dengan aman
        $buffer .= $chunk;
        while (($pos = strpos($buffer, "\n")) !== false) {
            $line   = substr($buffer, 0, $pos + 1);
            $buffer = substr($buffer, $pos + 1);
            echo rewrite_sse_line($line, $alias);
        }
        flush();
        return strlen($chunk);
    });

    $ok  = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);

    if ($buffer !== '') {
        echo rewrite_sse_line($buffer, $alias);
        flush();
    }

    if ($ok === false && !$headersSent) {
        send_error('Gagal menghubungi upstream: ' . $err, 502, 'api_error', 'upstream_error');
    }
}

function rewrite_sse_line(string $line, ?string $alias): string
{
    // Baris komentar OpenRouter (": OPENROUTER PROCESSING") tetap diteruskan;
    // klien OpenAI mengabaikannya.
    if ($alias === null || strncmp($line, 'data: ', 6) !== 0) {
        return $line;
    }
    $payload = trim(substr($line, 6));
    if ($payload === '' || $payload === '[DONE]') {
        return $line;
    }
    $json = json_decode($payload, true);
    if (!is_array($json) || !isset($json['model'])) {
        return $line;
    }
    $json['model'] = $alias;
    return 'data: ' . json_encode($json, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
}
