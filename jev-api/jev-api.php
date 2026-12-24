<?php
/**
 * JEV API — gateway satu file untuk aplikasi, web, dan game.
 * Cukup unggah file ini ke hosting PHP (7.4+ dengan ekstensi cURL).
 * Panduan lengkap: PANDUAN.md
 */

/* =====================================================================
 * 1. KONFIGURASI — EDIT BAGIAN INI
 * ===================================================================== */
$CONFIG = [
    // API key Sumopod. Hanya ada di server, tidak pernah dikirim ke pemanggil.
    'api_key'       => getenv('JEV_API_KEY') ?: 'ISI_API_KEY_SUMOPOD_ANDA',

    'endpoint_url'  => 'https://ai.sumopod.com/v1/systemone',
    'model'         => 'jev-1.14.0',
    'timeout'       => 25, // detik

    // Token untuk aplikasi Anda (bukan API key Sumopod). Boleh lebih dari satu,
    // misalnya satu per aplikasi, supaya bisa dicabut satu per satu.
    'access_tokens' => ['GANTI_TOKEN_APLIKASI'],

    // true = siapa pun boleh memanggil tanpa token (kredit Anda bisa dihabiskan).
    'allow_public'  => false,

    // Domain web yang boleh memanggil dari browser. ['*'] = semua.
    // Contoh: ['https://domainanda.com', 'https://game.domainanda.com']
    'allowed_origins' => ['*'],

    // Batas pemakaian
    'rate_limit_per_minute' => 60,     // per alamat IP, 0 = tanpa batas
    'max_state_chars'       => 8000,
    'max_questions'         => 16,

    // Di bawah nilai ini (0-100) hasil ditandai needs_review = true
    'review_threshold'      => 75,
];

/* =====================================================================
 * 2. PRESET — pemanggil cukup mengirim "preset": "nama"
 * ===================================================================== */
$PRESETS = [
    'moderation' => [
        'is_spam' => [
            'type'         => 'noul',
            'instructions' => 'Is this comment spam or self-promotion?',
            'criteria'     => [
                'true'  => 'Advertises a product, service, or unrelated link',
                'false' => 'Genuine reaction or question about the content',
            ],
        ],
        'action' => [
            'type'         => 'choice',
            'instructions' => 'What should a moderator do with this comment?',
            'criteria'     => [
                'approve' => 'Publish as is',
                'review'  => 'Hold for human check',
                'remove'  => 'Delete immediately',
            ],
        ],
        'toxicity' => [
            'type'         => 'score',
            'instructions' => 'How toxic is the language?',
            'criteria'     => ['Friendly', 'Neutral', 'Rude', 'Abusive'],
        ],
    ],
    'support' => [
        'category' => [
            'type'         => 'choice',
            'instructions' => 'Classify this support ticket into the right department.',
            'criteria'     => [
                'billing'   => 'Payment, double charge, invoice, or refund',
                'technical' => 'App bug, login error, or system downtime',
                'account'   => 'Profile, plan change, or account deletion',
                'general'   => 'General product inquiry',
            ],
        ],
        'urgent' => [
            'type'         => 'noul',
            'instructions' => 'Does this require immediate priority escalation?',
            'criteria'     => [
                'true'  => 'Financial loss, locked account, or critical outage',
                'false' => 'Can be handled in standard queue',
            ],
        ],
    ],
    'game_npc' => [
        'action' => [
            'type'         => 'choice',
            'instructions' => 'What should the game NPC do next in this situation?',
            'criteria'     => [
                'attack' => 'Fight the player or enemy',
                'defend' => 'Block, take cover, or protect',
                'flee'   => 'Run away to survive',
                'talk'   => 'Start or continue a conversation',
                'idle'   => 'Do nothing special',
            ],
        ],
        'aggression' => [
            'type'         => 'score',
            'instructions' => 'How hostile is the situation for the NPC?',
            'criteria'     => ['Calm', 'Tense', 'Hostile', 'Deadly'],
        ],
    ],
];

/* =====================================================================
 * 3. KODE PROGRAM — biasanya tidak perlu diubah
 * ===================================================================== */
ini_set('display_errors', '0'); // peringatan PHP tidak boleh merusak JSON
ini_set('serialize_precision', '-1'); // angka desimal ditulis ringkas: 2.36, bukan 2.3599999999...

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function fail(int $status, string $code, string $message, array $extra = []): void
{
    respond($status, ['ok' => false, 'code' => $code, 'error' => $message] + $extra);
}

/** Ubah nilai input menjadi teks; array/objek dianggap kosong. */
function text($value): string
{
    return is_scalar($value) ? trim((string) $value) : '';
}

/** "a,b,c" atau ["a","b","c"] menjadi daftar teks. */
function toList($value): array
{
    $items = is_array($value) ? $value : explode(',', text($value));
    return array_values(array_filter(array_map('text', $items), 'strlen'));
}

/** Fraksi 0-1 atau persen 0-100 menjadi persen. */
function percent($value): float
{
    $n = (float) $value;
    return round($n <= 1 ? $n * 100 : $n, 1);
}

function withinRateLimit(int $limit): bool
{
    if ($limit <= 0) {
        return true;
    }
    $key  = md5(__FILE__ . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'cli'));
    $file = @fopen(sys_get_temp_dir() . "/jev_rl_$key", 'c+');
    if (!$file) {
        return true; // folder sementara tidak bisa ditulis: jangan blokir
    }
    flock($file, LOCK_EX);
    $window = (int) floor(time() / 60);
    [$savedWindow, $count] = array_map('intval', explode(':', (stream_get_contents($file) ?: '0:0') . ':0'));
    $count = $savedWindow === $window ? $count + 1 : 1;
    ftruncate($file, 0);
    rewind($file);
    fwrite($file, "$window:$count");
    flock($file, LOCK_UN);
    fclose($file);
    return $count <= $limit;
}

/** Label skala untuk tipe score, dibaca dari probabilitas tertinggi. */
function scoreLabel(array $probabilities, array $levels): ?string
{
    if (!$probabilities || !$levels) {
        return null;
    }
    $top = (string) array_keys($probabilities, max($probabilities))[0];
    if (in_array($top, $levels, true)) {
        return $top;
    }
    if (!ctype_digit($top)) {
        return null;
    }
    $firstKey = min(array_map('intval', array_keys($probabilities))); // 0 atau 1
    return $levels[(int) $top - $firstKey] ?? null;
}

/** Seragamkan jawaban Jev agar mudah dibaca aplikasi/game. */
function simplify(array $answers, array $questions, float $threshold): array
{
    $results = [];
    foreach ($questions as $key => $question) {
        if (!array_key_exists($key, $answers)) {
            continue;
        }
        $item     = is_array($answers[$key]) ? $answers[$key] : ['value' => $answers[$key]];
        $type     = text($item['type'] ?? $question['type'] ?? 'choice');
        $criteria = is_array($question['criteria'] ?? null) ? $question['criteria'] : [];
        $rawProbs = $item['probabilities'] ?? $item['scores'] ?? $item['distribution'] ?? [];
        $probs    = [];
        foreach (is_array($rawProbs) ? $rawProbs : [] as $k => $v) {
            if (is_numeric($v)) {
                $probs[$k] = percent($v);
            }
        }

        $confidence = isset($item['confidence']) && is_numeric($item['confidence'])
            ? percent($item['confidence']) : null;
        $label = null;

        if ($type === 'noul' && is_numeric($item['noul'] ?? $item['probability'] ?? null)) {
            $pTrue      = percent($item['noul'] ?? $item['probability']);
            $value      = $pTrue >= 50;
            $confidence = $value ? $pTrue : round(100 - $pTrue, 1);
            $probs      = ['true' => $pTrue, 'false' => round(100 - $pTrue, 1)];
            $label      = text($criteria[$value ? 'true' : 'false'] ?? '') ?: null;
        } else {
            $value = $item[$type] ?? $item['choice'] ?? $item['score'] ?? $item['value'] ?? $item['answer'] ?? null;
            if ($value === null && $probs) {
                $value = array_keys($probs, max($probs))[0];
            }
            if ($confidence === null && $probs) {
                $confidence = is_string($value) && isset($probs[$value]) ? $probs[$value] : max($probs);
            }
            if ($type === 'score') {
                $label = scoreLabel($probs, $criteria);
            } elseif (is_scalar($value)) {
                $label = text($criteria[$value] ?? '') ?: null;
            }
        }

        $results[$key] = [
            'type'          => $type,
            'value'         => $value,
            'label'         => $label,
            'confidence'    => $confidence,
            'needs_review'  => $confidence !== null && $confidence < $threshold,
            'probabilities' => (object) $probs,
        ];
    }
    return $results;
}

// --- CORS --------------------------------------------------------------
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array('*', $CONFIG['allowed_origins'], true)) {
    header('Access-Control-Allow-Origin: *');
} else {
    header('Vary: Origin');
    if (in_array($origin, $CONFIG['allowed_origins'], true)) {
        header("Access-Control-Allow-Origin: $origin");
    } elseif ($origin !== '') {
        fail(403, 'origin_not_allowed', 'Domain ini tidak diizinkan memanggil API.');
    }
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method !== 'GET' && $method !== 'POST') {
    fail(405, 'method_not_allowed', 'Gunakan GET atau POST.');
}

if (!withinRateLimit((int) $CONFIG['rate_limit_per_minute'])) {
    header('Retry-After: 60');
    fail(429, 'rate_limited', 'Terlalu banyak permintaan. Coba lagi sebentar.');
}

// --- INPUT: JSON body, form-data, atau parameter URL --------------------
$rawBody = (string) file_get_contents('php://input', false, null, 0, 200001);
if (strlen($rawBody) > 200000) {
    fail(413, 'body_too_large', 'Data yang dikirim terlalu besar.');
}
$input = array_merge($_GET, $_POST);
$json  = json_decode($rawBody, true);
if (is_array($json)) {
    $input = array_merge($input, $json);
} elseif ($rawBody !== '' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== false) {
    fail(400, 'invalid_json', 'Body JSON tidak valid: ' . json_last_error_msg());
}

// Tanpa "state": tampilkan info layanan (berguna untuk cek apakah API hidup)
if (!isset($input['state']) || $input['state'] === '') {
    respond(200, [
        'ok'      => true,
        'service' => 'JEV API',
        'presets' => array_keys($PRESETS),
        'usage'   => 'Kirim state + (preset | questions | choices | levels | type=noul). Lihat PANDUAN.md',
    ]);
}

// --- AUTENTIKASI --------------------------------------------------------
if (!$CONFIG['allow_public']) {
    $tokens = array_values(array_diff(array_filter($CONFIG['access_tokens']), ['GANTI_TOKEN_APLIKASI']));
    if (!$tokens) {
        fail(500, 'not_configured', 'access_tokens belum diisi di jev-api.php.');
    }
    $auth  = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    $given = text($_SERVER['HTTP_X_API_KEY'] ?? '')
        ?: (preg_match('/^Bearer\s+(\S+)/i', $auth, $m) ? $m[1] : '')
        ?: text($input['token'] ?? '');
    $valid = false;
    foreach ($tokens as $token) {
        $valid = hash_equals((string) $token, $given) || $valid;
    }
    if (!$valid) {
        fail(401, 'unauthorized', 'Token tidak valid. Kirim header X-API-Key atau parameter token.');
    }
}

// --- SUSUN PERTANYAAN ---------------------------------------------------
$state = is_array($input['state'])
    ? json_encode($input['state'], JSON_UNESCAPED_UNICODE) // data game/aplikasi boleh berupa objek
    : text($input['state']);
if (!is_string($state) || $state === '') {
    fail(400, 'invalid_state', 'Parameter "state" harus berupa teks atau objek JSON.');
}
$length = function_exists('mb_strlen') ? mb_strlen($state, 'UTF-8') : strlen($state);
if ($length > $CONFIG['max_state_chars']) {
    fail(413, 'state_too_long', "state maksimal {$CONFIG['max_state_chars']} karakter.");
}

$q = text($input['q'] ?? '');
$questions = null;

if (!empty($input['questions'])) {
    $questions = is_string($input['questions'])
        ? json_decode($input['questions'], true)
        : $input['questions'];
} elseif (text($input['preset'] ?? '') !== '') {
    $name = text($input['preset']);
    if (!isset($PRESETS[$name])) {
        fail(400, 'unknown_preset', "Preset \"$name\" tidak ada.", ['presets' => array_keys($PRESETS)]);
    }
    $questions = $PRESETS[$name];
} elseif (!empty($input['choices'])) {
    // Pintasan pilihan: choices=serang,lari atau choices=a:Deskripsi A,b:Deskripsi B
    $criteria = [];
    foreach (toList($input['choices']) as $item) {
        [$k, $v] = array_map('trim', explode(':', $item, 2) + [1 => '']);
        $criteria[$k] = $v !== '' ? $v : $k;
    }
    if (count($criteria) >= 2) {
        $questions = ['decision' => [
            'type'         => 'choice',
            'instructions' => $q ?: 'Choose the best option for the given state.',
            'criteria'     => $criteria,
        ]];
    }
} elseif (!empty($input['levels'])) {
    // Pintasan skala: levels=Rendah,Sedang,Tinggi (urut dari terendah)
    $levels = toList($input['levels']);
    if (count($levels) >= 2) {
        $questions = ['decision' => [
            'type'         => 'score',
            'instructions' => $q ?: 'Rate the given state on this scale.',
            'criteria'     => $levels,
        ]];
    }
} elseif (text($input['type'] ?? '') === 'noul' && $q !== '') {
    // Pintasan ya/tidak: type=noul&q=Pertanyaan
    $questions = ['decision' => [
        'type'         => 'noul',
        'instructions' => $q,
        'criteria'     => ['true' => 'Yes', 'false' => 'No'],
    ]];
}

if (!is_array($questions) || !$questions) {
    fail(400, 'missing_questions', 'Sertakan "preset", "questions", "choices" (min. 2), "levels" (min. 2), atau type=noul + q.');
}
if (count($questions) > $CONFIG['max_questions']) {
    fail(400, 'too_many_questions', "Maksimal {$CONFIG['max_questions']} pertanyaan per panggilan.");
}
foreach ($questions as $key => $question) {
    if (!is_array($question) || !in_array($question['type'] ?? '', ['noul', 'choice', 'score'], true)) {
        fail(400, 'invalid_question', "Pertanyaan \"$key\" harus memiliki type: noul, choice, atau score.");
    }
}

// --- PANGGIL JEV ---------------------------------------------------------
if ($CONFIG['api_key'] === '' || $CONFIG['api_key'] === 'ISI_API_KEY_SUMOPOD_ANDA') {
    fail(500, 'not_configured', 'api_key belum diisi di jev-api.php.');
}
if (!function_exists('curl_init')) {
    fail(500, 'curl_missing', 'Ekstensi PHP cURL belum aktif di server.');
}

// Endpoint, model, dan key hanya berasal dari $CONFIG, tidak dari pemanggil.
$payload = json_encode([
    'model'     => $CONFIG['model'],
    'state'     => $state,
    'questions' => (object) $questions,
], JSON_UNESCAPED_UNICODE);
if ($payload === false) {
    fail(400, 'invalid_encoding', 'Teks harus berformat UTF-8.');
}

$start = microtime(true);
$ch = curl_init($CONFIG['endpoint_url']);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT        => (int) $CONFIG['timeout'],
    CURLOPT_HTTPHEADER     => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $CONFIG['api_key'],
    ],
    CURLOPT_POSTFIELDS     => $payload,
]);
$response = curl_exec($ch);
$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr  = curl_error($ch);
curl_close($ch);
$latency = (int) round((microtime(true) - $start) * 1000);

if ($response === false) {
    error_log("JEV API cURL: $curlErr");
    fail(502, 'upstream_unreachable', 'Server Jev tidak bisa dihubungi. Coba lagi.');
}
$data = json_decode($response, true);
if ($httpCode < 200 || $httpCode >= 300 || !is_array($data)) {
    error_log("JEV API upstream $httpCode: " . substr($response, 0, 500));
    fail(502, 'upstream_error', "Server Jev menolak permintaan (HTTP $httpCode). Detail ada di error log server.", [
        'upstream_status' => $httpCode,
    ]);
}

// --- BALASAN -------------------------------------------------------------
$format = strtolower(text($input['format'] ?? ''));
if ($format === 'raw') {
    echo $response;
    exit;
}

$answers = $data['answers'] ?? $data['decisions'] ?? $data['results'] ?? $data;
$results = simplify(is_array($answers) ? $answers : [], $questions, (float) $CONFIG['review_threshold']);
if (!$results) {
    fail(502, 'unexpected_response', 'Balasan Jev tidak berisi jawaban.', ['data' => $data]);
}
$first = reset($results);

// format=text: hanya nilai jawaban pertama, tanpa JSON (untuk game/perangkat sederhana)
if ($format === 'text') {
    header('Content-Type: text/plain; charset=utf-8');
    $value = $first['value'];
    echo is_bool($value) ? ($value ? 'true' : 'false') : (is_scalar($value) ? $value : json_encode($value));
    exit;
}

respond(200, [
    'ok'           => true,
    'answer'       => $first['value'],
    'confidence'   => $first['confidence'],
    'needs_review' => $first['needs_review'],
    'results'      => $results,
    'latency_ms'   => $latency,
    'model'        => $CONFIG['model'],
    'data'         => $data,
]);
