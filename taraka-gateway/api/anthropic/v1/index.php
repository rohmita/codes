<?php
/**
 * TARAKA API Gateway (Anthropic-compatible) -> OpenRouter
 *
 * Lokasi file : https://taraka.id/api/anthropic/v1/index.php
 * Base URL    : https://taraka.id/api/anthropic      (SDK menambahkan /v1/... sendiri)
 *
 * Endpoint:
 *   POST /api/anthropic/v1/messages               (mendukung "stream": true)
 *   POST /api/anthropic/v1/messages/count_tokens  (perkiraan)
 *   GET  /api/anthropic/v1/models
 *   GET  /api/anthropic/v1/models/{model}
 *
 * Auth   : x-api-key: TARAKA   (atau Authorization: Bearer TARAKA)
 * Model  : "fast" atau "slow"
 *
 * Gateway menerjemahkan format Anthropic Messages <-> OpenAI Chat Completions,
 * sehingga bisa dipakai dengan model OpenRouter apa pun.
 */

// =====================================================================
//  KONFIGURASI OPENROUTER  (ubah di sini)
// =====================================================================
$OPENROUTER_URL     = 'https://openrouter.ai/api/v1';
$OPENROUTER_API_KEY = 'sk-or-v1-GANTI_DENGAN_API_KEY_OPENROUTER_ANDA';

// Pemetaan model gateway -> model OpenRouter
$MODELS = [
    'fast' => 'openrouter/free',
    'slow' => 'openrouter/free',
];

// Model yang dipakai bila klien mengirim nama lain (mis. Claude Code mengirim
// "claude-sonnet-4-5"). null = tolak nama model selain di $MODELS.
// Contoh: 'slow'  -> semua nama lain diarahkan ke model slow.
$FALLBACK_MODEL = null;

// =====================================================================
//  KONFIGURASI GATEWAY
// =====================================================================
$GATEWAY_API_KEY = 'TARAKA';            // API key yang dipakai klien
$APP_REFERER     = 'https://taraka.id'; // dikirim ke OpenRouter (opsional)
$APP_TITLE       = 'TARAKA Gateway';    // dikirim ke OpenRouter (opsional)
$TIMEOUT         = 300;                 // detik
$DEFAULT_MAX_TOKENS = 4096;             // bila klien tidak mengirim max_tokens

// =====================================================================
//  JANGAN UBAH DI BAWAH INI KECUALI PERLU
// =====================================================================

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Authorization, Content-Type, X-Api-Key, Anthropic-Version, Anthropic-Beta, Anthropic-Dangerous-Direct-Browser-Access');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

const JSON_FLAGS = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;

// ---------- Helper ----------
function send_json($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_FLAGS);
    exit;
}

function error_type_for(int $status): string
{
    switch ($status) {
        case 400: return 'invalid_request_error';
        case 401: return 'authentication_error';
        case 402: return 'billing_error';
        case 403: return 'permission_error';
        case 404: return 'not_found_error';
        case 413: return 'request_too_large';
        case 429: return 'rate_limit_error';
        case 503:
        case 529: return 'overloaded_error';
        default:  return $status >= 500 ? 'api_error' : 'invalid_request_error';
    }
}

function anthropic_error_body(string $message, int $status): array
{
    return ['type' => 'error', 'error' => ['type' => error_type_for($status), 'message' => $message]];
}

function send_error(string $message, int $status = 400): void
{
    send_json(anthropic_error_body($message, $status), $status);
}

/** Ambil pesan error dari respons OpenRouter (format OpenAI) */
function upstream_error_message($raw): string
{
    $j = is_array($raw) ? $raw : json_decode((string) $raw, true);
    if (is_array($j) && isset($j['error'])) {
        $e   = $j['error'];
        $msg = is_array($e) ? ($e['message'] ?? json_encode($e)) : (string) $e;
        if (is_array($e) && !empty($e['metadata']['raw'])) {
            $msg .= ' (' . (is_string($e['metadata']['raw']) ? $e['metadata']['raw'] : json_encode($e['metadata']['raw'])) . ')';
        }
        return $msg;
    }
    return trim(substr((string) $raw, 0, 500)) ?: 'Upstream error';
}

function get_route(): string
{
    if (!empty($_SERVER['PATH_INFO'])) {
        return '/' . trim($_SERVER['PATH_INFO'], '/');
    }
    if (!empty($_GET['route'])) {
        return '/' . trim($_GET['route'], '/');
    }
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
    if (!empty($_SERVER['HTTP_X_API_KEY'])) {
        return trim($_SERVER['HTTP_X_API_KEY']);
    }
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($auth === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            $lk = strtolower($k);
            if ($lk === 'x-api-key') { return trim($v); }
            if ($lk === 'authorization') { $auth = $v; }
        }
    }
    if (preg_match('/^\s*Bearer\s+(.+)$/i', $auth, $m)) {
        return trim($m[1]);
    }
    return '';
}

function model_object(string $id): array
{
    return [
        'type'         => 'model',
        'id'           => $id,
        'display_name' => 'TARAKA ' . ucfirst($id),
        'created_at'   => '2025-01-01T00:00:00Z',
    ];
}

function resolve_alias($name): ?string
{
    global $MODELS, $FALLBACK_MODEL;
    if (is_string($name) && isset($MODELS[$name])) {
        return $name;
    }
    if ($FALLBACK_MODEL !== null && isset($MODELS[$FALLBACK_MODEL])) {
        return $FALLBACK_MODEL;
    }
    return null;
}

function new_id(string $prefix): string
{
    return $prefix . bin2hex(random_bytes(12));
}

// ---------- Autentikasi ----------
if (!hash_equals($GATEWAY_API_KEY, get_client_key())) {
    send_error('Invalid API key. Gunakan header "x-api-key: <API_KEY>".', 401);
}

// ---------- Routing ----------
$route = get_route();

// GET /models
if ($method === 'GET' && $route === '/models') {
    $ids = array_keys($MODELS);
    send_json([
        'data'     => array_map('model_object', $ids),
        'has_more' => false,
        'first_id' => $ids[0] ?? null,
        'last_id'  => $ids[count($ids) - 1] ?? null,
    ]);
}

// GET /models/{id}
if ($method === 'GET' && preg_match('#^/models/([^/]+)$#', $route, $m)) {
    $id = urldecode($m[1]);
    if (!isset($MODELS[$id])) {
        send_error("model: $id", 404);
    }
    send_json(model_object($id));
}

if ($method === 'POST' && in_array($route, ['/messages', '/messages/count_tokens'], true)) {
    $body = json_decode(file_get_contents('php://input'), true);
    if (!is_array($body)) {
        send_error('Request body harus JSON yang valid.');
    }

    // POST /messages/count_tokens  -> perkiraan kasar (± 4 karakter per token)
    if ($route === '/messages/count_tokens') {
        $text = json_encode([$body['system'] ?? '', $body['messages'] ?? [], $body['tools'] ?? []], JSON_FLAGS);
        send_json(['input_tokens' => (int) ceil(mb_strlen($text) / 4)]);
    }

    // POST /messages
    $alias = resolve_alias($body['model'] ?? '');
    if ($alias === null) {
        send_error('model: Model tidak dikenal. Gunakan salah satu: ' . implode(', ', array_keys($MODELS)) . '.');
    }
    if (empty($body['messages']) || !is_array($body['messages'])) {
        send_error('messages: Field required');
    }

    $openai = anthropic_to_openai($body, $MODELS[$alias]);
    $wantThinking = isset($body['thinking']['type']) && $body['thinking']['type'] === 'enabled';

    if (!empty($body['stream'])) {
        stream_messages($openai, $alias, $wantThinking);
    } else {
        $data = call_upstream($openai);
        send_json(openai_to_anthropic($data, $alias, $wantThinking));
    }
    exit;
}

send_error("Endpoint tidak ditemukan: $method $route", 404);


// =====================================================================
//  Terjemahan request: Anthropic Messages -> OpenAI Chat Completions
// =====================================================================
function blocks_to_text($content): string
{
    if (is_string($content)) {
        return $content;
    }
    $out = [];
    foreach ((array) $content as $b) {
        if (is_array($b) && ($b['type'] ?? '') === 'text') {
            $out[] = $b['text'] ?? '';
        }
    }
    return implode("\n", $out);
}

function convert_user_part(array $b): ?array
{
    $type = $b['type'] ?? '';
    if ($type === 'text') {
        $p = ['type' => 'text', 'text' => $b['text'] ?? ''];
        if (isset($b['cache_control'])) {
            $p['cache_control'] = $b['cache_control'];
        }
        return $p;
    }
    if ($type === 'image') {
        $src = $b['source'] ?? [];
        if (($src['type'] ?? '') === 'base64') {
            $url = 'data:' . ($src['media_type'] ?? 'image/png') . ';base64,' . ($src['data'] ?? '');
        } else {
            $url = $src['url'] ?? '';
        }
        return ['type' => 'image_url', 'image_url' => ['url' => $url]];
    }
    if ($type === 'document') {
        $src = $b['source'] ?? [];
        if (($src['type'] ?? '') === 'base64') {
            return ['type' => 'file', 'file' => [
                'filename'  => $b['title'] ?? 'document.pdf',
                'file_data' => 'data:' . ($src['media_type'] ?? 'application/pdf') . ';base64,' . ($src['data'] ?? ''),
            ]];
        }
        if (($src['type'] ?? '') === 'text') {
            return ['type' => 'text', 'text' => $src['data'] ?? ''];
        }
        if (($src['type'] ?? '') === 'url') {
            return ['type' => 'file', 'file' => ['filename' => $b['title'] ?? 'document.pdf', 'file_data' => $src['url'] ?? '']];
        }
    }
    return null; // blok lain (thinking, dsb.) diabaikan
}

/** Ringkas daftar part: jika semuanya teks biasa, jadikan satu string */
function compact_parts(array $parts)
{
    foreach ($parts as $p) {
        if ($p['type'] !== 'text' || isset($p['cache_control'])) {
            return $parts;
        }
    }
    return implode("\n", array_column($parts, 'text'));
}

function anthropic_to_openai(array $req, string $upstreamModel): array
{
    global $DEFAULT_MAX_TOKENS;
    $messages = [];

    // System prompt
    if (!empty($req['system'])) {
        if (is_string($req['system'])) {
            $messages[] = ['role' => 'system', 'content' => $req['system']];
        } else {
            $parts = [];
            foreach ($req['system'] as $b) {
                if (($b['type'] ?? '') === 'text') {
                    $p = ['type' => 'text', 'text' => $b['text'] ?? ''];
                    if (isset($b['cache_control'])) { $p['cache_control'] = $b['cache_control']; }
                    $parts[] = $p;
                }
            }
            if ($parts) {
                $messages[] = ['role' => 'system', 'content' => compact_parts($parts)];
            }
        }
    }

    foreach ($req['messages'] as $msg) {
        $role    = $msg['role'] ?? 'user';
        $content = $msg['content'] ?? '';

        if (is_string($content)) {
            $messages[] = ['role' => $role, 'content' => $content];
            continue;
        }

        if ($role === 'assistant') {
            $text  = [];
            $calls = [];
            foreach ($content as $b) {
                $t = $b['type'] ?? '';
                if ($t === 'text') {
                    $text[] = $b['text'] ?? '';
                } elseif ($t === 'tool_use') {
                    $input   = $b['input'] ?? [];
                    $calls[] = [
                        'id'       => $b['id'] ?? new_id('toolu_'),
                        'type'     => 'function',
                        'function' => [
                            'name'      => $b['name'] ?? '',
                            'arguments' => empty($input) ? '{}' : json_encode($input, JSON_FLAGS),
                        ],
                    ];
                }
            }
            $m = ['role' => 'assistant', 'content' => $text ? implode("\n", $text) : null];
            if ($calls) {
                $m['tool_calls'] = $calls;
            }
            if ($m['content'] === null && !$calls) {
                $m['content'] = '';
            }
            $messages[] = $m;
            continue;
        }

        // role user: tool_result -> pesan role "tool", sisanya -> pesan user
        $parts = [];
        foreach ($content as $b) {
            if (($b['type'] ?? '') === 'tool_result') {
                $res = blocks_to_text($b['content'] ?? '');
                if (!empty($b['is_error'])) {
                    $res = "[ERROR] " . $res;
                }
                $messages[] = ['role' => 'tool', 'tool_call_id' => $b['tool_use_id'] ?? '', 'content' => $res];
            } else {
                $p = convert_user_part($b);
                if ($p !== null) { $parts[] = $p; }
            }
        }
        if ($parts) {
            $messages[] = ['role' => 'user', 'content' => compact_parts($parts)];
        }
    }

    $out = [
        'model'      => $upstreamModel,
        'messages'   => $messages,
        'max_tokens' => (int) ($req['max_tokens'] ?? $DEFAULT_MAX_TOKENS),
    ];
    foreach (['temperature', 'top_p', 'top_k'] as $k) {
        if (isset($req[$k])) { $out[$k] = $req[$k]; }
    }
    if (!empty($req['stop_sequences'])) {
        $out['stop'] = $req['stop_sequences'];
    }
    if (!empty($req['metadata']['user_id'])) {
        $out['user'] = (string) $req['metadata']['user_id'];
    }
    if (isset($req['thinking']['type']) && $req['thinking']['type'] === 'enabled') {
        $out['reasoning'] = ['max_tokens' => (int) ($req['thinking']['budget_tokens'] ?? 1024)];
    }

    // Tools
    if (!empty($req['tools'])) {
        $tools = [];
        foreach ($req['tools'] as $t) {
            if (!isset($t['input_schema'])) {
                continue; // tool bawaan server Anthropic (web_search, dsb.) tidak didukung
            }
            $schema = $t['input_schema'];
            if (empty($schema['properties'])) {
                $schema['properties'] = new stdClass();
            }
            $tools[] = ['type' => 'function', 'function' => [
                'name'        => $t['name'],
                'description' => $t['description'] ?? '',
                'parameters'  => $schema,
            ]];
        }
        if ($tools) {
            $out['tools'] = $tools;
        }
    }
    if (!empty($req['tool_choice']['type']) && !empty($out['tools'])) {
        $tc = $req['tool_choice'];
        switch ($tc['type']) {
            case 'auto': $out['tool_choice'] = 'auto'; break;
            case 'any':  $out['tool_choice'] = 'required'; break;
            case 'none': $out['tool_choice'] = 'none'; break;
            case 'tool': $out['tool_choice'] = ['type' => 'function', 'function' => ['name' => $tc['name'] ?? '']]; break;
        }
        if (!empty($tc['disable_parallel_tool_use'])) {
            $out['parallel_tool_calls'] = false;
        }
    }

    return $out;
}


// =====================================================================
//  Terjemahan respons: OpenAI Chat Completions -> Anthropic Messages
// =====================================================================
function map_stop_reason(?string $finish): ?string
{
    switch ($finish) {
        case null:             return null;
        case 'length':         return 'max_tokens';
        case 'tool_calls':
        case 'function_call':  return 'tool_use';
        case 'content_filter': return 'refusal';
        default:               return 'end_turn';
    }
}

function map_usage(?array $u): array
{
    $u = $u ?? [];
    $usage = [
        'input_tokens'  => (int) ($u['prompt_tokens'] ?? 0),
        'output_tokens' => (int) ($u['completion_tokens'] ?? 0),
    ];
    $cached = (int) ($u['prompt_tokens_details']['cached_tokens'] ?? 0);
    if ($cached > 0) {
        $usage['cache_read_input_tokens'] = $cached;
        $usage['input_tokens'] = max(0, $usage['input_tokens'] - $cached);
    }
    return $usage;
}

function openai_to_anthropic(array $data, string $alias, bool $wantThinking): array
{
    $choice  = $data['choices'][0] ?? [];
    $msg     = $choice['message'] ?? [];
    $content = [];

    if ($wantThinking && !empty($msg['reasoning'])) {
        $content[] = ['type' => 'thinking', 'thinking' => $msg['reasoning'], 'signature' => ''];
    }
    if (isset($msg['content']) && $msg['content'] !== '') {
        $content[] = ['type' => 'text', 'text' => is_string($msg['content']) ? $msg['content'] : blocks_to_text($msg['content'])];
    }
    foreach ($msg['tool_calls'] ?? [] as $tc) {
        $input = json_decode($tc['function']['arguments'] ?? '', true);
        $content[] = [
            'type'  => 'tool_use',
            'id'    => $tc['id'] ?? new_id('toolu_'),
            'name'  => $tc['function']['name'] ?? '',
            'input' => is_array($input) && $input ? $input : new stdClass(),
        ];
    }
    if (!$content) {
        $content[] = ['type' => 'text', 'text' => ''];
    }

    return [
        'id'            => 'msg_' . preg_replace('/[^A-Za-z0-9_-]/', '', $data['id'] ?? bin2hex(random_bytes(12))),
        'type'          => 'message',
        'role'          => 'assistant',
        'model'         => $alias,
        'content'       => $content,
        'stop_reason'   => map_stop_reason($choice['finish_reason'] ?? 'stop'),
        'stop_sequence' => null,
        'usage'         => map_usage($data['usage'] ?? null),
    ];
}


// =====================================================================
//  Pemanggilan OpenRouter
// =====================================================================
function upstream_curl(array $payload)
{
    global $OPENROUTER_URL, $OPENROUTER_API_KEY, $APP_REFERER, $APP_TITLE, $TIMEOUT;
    $ch = curl_init(rtrim($OPENROUTER_URL, '/') . '/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload, JSON_FLAGS),
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . $OPENROUTER_API_KEY,
            'Content-Type: application/json',
            'HTTP-Referer: ' . $APP_REFERER,
            'X-Title: ' . $APP_TITLE,
        ],
        CURLOPT_TIMEOUT        => $TIMEOUT,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);
    return $ch;
}

function call_upstream(array $payload): array
{
    $ch = upstream_curl($payload);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $resp   = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err    = curl_error($ch);
    curl_close($ch);

    if ($resp === false) {
        send_error('Gagal menghubungi upstream: ' . $err, 502);
    }
    $data = json_decode($resp, true);
    if ($status !== 200 || !is_array($data) || isset($data['error']) || empty($data['choices'])) {
        $code = ($status >= 400) ? $status : 502;
        if (is_array($data) && isset($data['error']['code']) && is_int($data['error']['code']) && $data['error']['code'] >= 400) {
            $code = $data['error']['code'];
        }
        send_error(upstream_error_message($resp), $code);
    }
    return $data;
}


// =====================================================================
//  Streaming: SSE OpenAI -> SSE Anthropic
// =====================================================================
function sse(string $event, array $data): void
{
    echo "event: $event\ndata: " . json_encode($data, JSON_FLAGS) . "\n\n";
    flush();
}

function stream_messages(array $payload, string $alias, bool $wantThinking): void
{
    $payload['stream']         = true;
    $payload['stream_options'] = ['include_usage' => true];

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

    $st = [
        'status'   => 0,
        'started'  => false,   // header SSE + message_start sudah dikirim
        'isError'  => false,
        'errBody'  => '',
        'buffer'   => '',
        'index'    => -1,      // index content block saat ini
        'open'     => null,    // 'text' | 'thinking' | 'tool:<n>'
        'tools'    => [],      // index tool OpenAI -> sudah dibuka?
        'stop'     => null,
        'usage'    => null,
        'finished' => false,
        'msgId'    => new_id('msg_'),
    ];

    $ch = upstream_curl($payload);

    curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $line) use (&$st) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $line, $m)) {
            $st['status'] = (int) $m[1];
        }
        return strlen($line);
    });

    curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, $chunk) use (&$st, $alias, $wantThinking) {
        if ($st['status'] !== 200) {
            $st['isError'] = true;
            $st['errBody'] .= $chunk;
            return strlen($chunk);
        }
        $st['buffer'] .= $chunk;
        while (($pos = strpos($st['buffer'], "\n")) !== false) {
            $line         = trim(substr($st['buffer'], 0, $pos));
            $st['buffer'] = substr($st['buffer'], $pos + 1);
            handle_openai_line($line, $st, $alias, $wantThinking);
        }
        return strlen($chunk);
    });

    $ok  = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);

    if (trim($st['buffer']) !== '') {
        handle_openai_line(trim($st['buffer']), $st, $alias, $wantThinking);
    }

    if ($st['isError'] || ($ok === false && !$st['started'])) {
        $msg  = $st['isError'] ? upstream_error_message($st['errBody']) : 'Gagal menghubungi upstream: ' . $err;
        $code = $st['isError'] ? ($st['status'] ?: 502) : 502;
        if (!$st['started']) {
            send_error($msg, $code);
        }
        sse('error', anthropic_error_body($msg, $code));
        return;
    }

    finish_stream($st);
}

function start_stream(array &$st, string $alias): void
{
    if ($st['started']) {
        return;
    }
    $st['started'] = true;
    http_response_code(200);
    header('Content-Type: text/event-stream; charset=utf-8');
    header('Cache-Control: no-cache');
    header('Connection: keep-alive');
    header('X-Accel-Buffering: no');

    sse('message_start', ['type' => 'message_start', 'message' => [
        'id'            => $st['msgId'],
        'type'          => 'message',
        'role'          => 'assistant',
        'model'         => $alias,
        'content'       => [],
        'stop_reason'   => null,
        'stop_sequence' => null,
        'usage'         => ['input_tokens' => 0, 'output_tokens' => 0],
    ]]);
    sse('ping', ['type' => 'ping']);
}

function close_block(array &$st): void
{
    if ($st['open'] === null) {
        return;
    }
    if ($st['open'] === 'thinking') {
        sse('content_block_delta', ['type' => 'content_block_delta', 'index' => $st['index'],
            'delta' => ['type' => 'signature_delta', 'signature' => '']]);
    }
    sse('content_block_stop', ['type' => 'content_block_stop', 'index' => $st['index']]);
    $st['open'] = null;
}

function open_block(array &$st, string $kind, array $block): void
{
    close_block($st);
    $st['index']++;
    $st['open'] = $kind;
    sse('content_block_start', ['type' => 'content_block_start', 'index' => $st['index'], 'content_block' => $block]);
}

function handle_openai_line(string $line, array &$st, string $alias, bool $wantThinking): void
{
    if ($line === '' || $line[0] === ':' || strncmp($line, 'data:', 5) !== 0) {
        return; // baris kosong / komentar keep-alive OpenRouter
    }
    $payload = trim(substr($line, 5));
    if ($payload === '[DONE]') {
        return;
    }
    $j = json_decode($payload, true);
    if (!is_array($j)) {
        return;
    }

    start_stream($st, $alias);

    if (isset($j['error'])) {
        close_block($st);
        $code = (isset($j['error']['code']) && is_int($j['error']['code'])) ? $j['error']['code'] : 500;
        sse('error', anthropic_error_body(upstream_error_message($j), $code));
        $st['finished'] = true;
        return;
    }
    if (!empty($j['usage'])) {
        $st['usage'] = $j['usage'];
    }

    $choice = $j['choices'][0] ?? null;
    if (!$choice) {
        return;
    }
    $delta = $choice['delta'] ?? [];

    // Thinking / reasoning
    if ($wantThinking && isset($delta['reasoning']) && $delta['reasoning'] !== '') {
        if ($st['open'] !== 'thinking') {
            open_block($st, 'thinking', ['type' => 'thinking', 'thinking' => '', 'signature' => '']);
        }
        sse('content_block_delta', ['type' => 'content_block_delta', 'index' => $st['index'],
            'delta' => ['type' => 'thinking_delta', 'thinking' => $delta['reasoning']]]);
    }

    // Teks
    if (isset($delta['content']) && is_string($delta['content']) && $delta['content'] !== '') {
        if ($st['open'] !== 'text') {
            open_block($st, 'text', ['type' => 'text', 'text' => '']);
        }
        sse('content_block_delta', ['type' => 'content_block_delta', 'index' => $st['index'],
            'delta' => ['type' => 'text_delta', 'text' => $delta['content']]]);
    }

    // Tool calls
    foreach ($delta['tool_calls'] ?? [] as $tc) {
        $n    = $tc['index'] ?? 0;
        $kind = 'tool:' . $n;
        if (!isset($st['tools'][$n])) {
            $st['tools'][$n] = true;
            open_block($st, $kind, [
                'type'  => 'tool_use',
                'id'    => $tc['id'] ?? new_id('toolu_'),
                'name'  => $tc['function']['name'] ?? '',
                'input' => new stdClass(),
            ]);
        }
        $args = $tc['function']['arguments'] ?? '';
        if ($args !== '' && $st['open'] === $kind) {
            sse('content_block_delta', ['type' => 'content_block_delta', 'index' => $st['index'],
                'delta' => ['type' => 'input_json_delta', 'partial_json' => $args]]);
        }
    }

    if (!empty($choice['finish_reason'])) {
        $st['stop'] = map_stop_reason($choice['finish_reason']);
    }
}

function finish_stream(array &$st): void
{
    if ($st['finished']) {
        return;
    }
    if (!$st['started']) {
        send_error('Upstream tidak mengirim respons.', 502);
    }
    if ($st['index'] < 0) {
        // Pastikan minimal ada satu content block
        open_block($st, 'text', ['type' => 'text', 'text' => '']);
    }
    close_block($st);

    $usage = map_usage($st['usage']);
    sse('message_delta', [
        'type'  => 'message_delta',
        'delta' => ['stop_reason' => $st['stop'] ?? 'end_turn', 'stop_sequence' => null],
        'usage' => $usage,
    ]);
    sse('message_stop', ['type' => 'message_stop']);
    $st['finished'] = true;
}
