<?php
/**
 * =========================================================================
 * 1. KONFIGURASI UTAMA JEV AI (EDIT BAGIAN INI)
 * =========================================================================
 */
$CONFIG = [
    // Endpoint Sumopod System One (Jev)
    'endpoint_url'         => 'https://ai.sumopod.com/v1/systemone',

    // Masukkan SUMOPOD_API_KEY Anda di sini
    'api_key'              => getenv('JEV_API_KEY') ?: 'ISI_SUMOPOD_API_KEY_ANDA_DI_SINI',

    // Model Jev
    'model'                => 'jev-1.14.0',

    // Timeout request cURL (detik)
    'timeout'              => 25,

    // Ambang batas keyakinan (0-100). Di bawah nilai ini -> ditandai "Perlu Tinjauan Manusia"
    'escalation_threshold' => 75,

    // Identitas Aplikasi
    'app_name'             => 'Jev Decision Studio',
    'app_subtitle'         => 'System One — Mesin Pengambilan Keputusan Umum',
];

/**
 * =========================================================================
 * 2. BACKEND HANDLER (PHP AJAX API)
 * =========================================================================
 */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['api']) && $_GET['api'] === 'decide') {
    header('Content-Type: application/json; charset=utf-8');

    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['error' => 'Format request JSON tidak valid.']);
        exit;
    }

    $ov        = $data['override'] ?? [];
    // Endpoint & model SENGAJA hanya dari $CONFIG. Jika pemanggil boleh mengganti
    // endpoint, API key bisa dikirim ke server milik orang lain.
    $endpoint  = $CONFIG['endpoint_url'];
    $model     = $CONFIG['model'];
    $threshold = isset($ov['threshold']) && is_numeric($ov['threshold']) ? (float)$ov['threshold'] : (float)$CONFIG['escalation_threshold'];
    $apiKey    = $CONFIG['api_key'];

    if (empty($apiKey) || $apiKey === 'ISI_SUMOPOD_API_KEY_ANDA_DI_SINI') {
        http_response_code(400);
        echo json_encode(['error' => 'API Key belum diisi. Edit $CONFIG["api_key"] di bagian awal file index.php.']);
        exit;
    }

    $state     = trim($data['state'] ?? '');
    $questions = $data['questions'] ?? [];

    if ($state === '' || !is_array($questions) || empty($questions)) {
        http_response_code(400);
        echo json_encode(['error' => 'Teks kasus (state) dan minimal satu pertanyaan keputusan wajib diisi.']);
        exit;
    }

    if (!function_exists('curl_init')) {
        http_response_code(500);
        echo json_encode(['error' => 'Ekstensi PHP cURL belum aktif di server.']);
        exit;
    }

    $payload = [
        'model'     => $model,
        'state'     => $state,
        'questions' => $questions,
    ];

    $startTime = microtime(true);

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_TIMEOUT        => (int)$CONFIG['timeout'],
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey,
        ],
        CURLOPT_POSTFIELDS     => json_encode($payload, JSON_UNESCAPED_UNICODE),
    ]);

    $response = curl_exec($ch);
    $curlErr  = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $latencyMs = round((microtime(true) - $startTime) * 1000, 1);

    if ($curlErr) {
        http_response_code(502);
        echo json_encode([
            'error'        => 'Gagal menghubungi endpoint Jev: ' . $curlErr,
            'sent_payload' => $payload,
        ]);
        exit;
    }

    $decoded = json_decode($response, true);
    if ($httpCode < 200 || $httpCode >= 300 || !is_array($decoded)) {
        $errMsg = $decoded['error']['message'] ?? ($decoded['message'] ?? ($decoded['detail'] ?? "HTTP {$httpCode}"));
        if (is_array($errMsg)) $errMsg = json_encode($errMsg);
        http_response_code(502);
        echo json_encode([
            'error'        => "Error dari Endpoint Jev ({$httpCode}): {$errMsg}",
            'sent_payload' => $payload,
            'raw'          => $decoded ?? $response,
        ]);
        exit;
    }

    $normalized = normalizeJevResults($decoded, $questions, $threshold);

    echo json_encode([
        'ok'           => true,
        'latency_ms'   => $latencyMs,
        'threshold'    => $threshold,
        'results'      => $normalized,
        'sent_payload' => $payload,
        'raw'          => $decoded,
    ]);
    exit;
}

/**
 * Normalisasi struktur balasan dari endpoint System One
 */
function normalizeJevResults(array $raw, array $questions, float $threshold): array {
    $container = $raw['decisions'] ?? $raw['answers'] ?? $raw['results'] ?? $raw['output'] ?? $raw;
    $out = [];

    foreach ($questions as $qKey => $qDef) {
        $item = is_array($container) && array_key_exists($qKey, $container) ? $container[$qKey] : null;

        if (!is_array($item)) {
            $valStr = is_bool($item) ? ($item ? 'true' : 'false') : (string)($item ?? '-');
            $out[$qKey] = [
                'key'                => $qKey,
                'type'               => $qDef['type'] ?? 'choice',
                'instructions'       => $qDef['instructions'] ?? '',
                'decision'           => $valStr,
                'decision_label'     => resolveLabel($valStr, $qDef['criteria'] ?? []),
                'confidence'         => null,
                'needs_human_review' => false,
                'probabilities'      => [],
            ];
            continue;
        }

        $rawProbs = $item['probabilities'] ?? $item['scores'] ?? $item['distribution'] ?? $item['probs'] ?? [];
        $probs = [];

        if (is_array($rawProbs)) {
            foreach ($rawProbs as $pk => $pv) {
                if (is_numeric($pv)) {
                    $num = (float)$pv;
                    $pct = $num <= 1 ? round($num * 100, 1) : round($num, 1);
                    $probs[] = [
                        'key'         => (string)$pk,
                        'label'       => resolveLabel((string)$pk, $qDef['criteria'] ?? []),
                        'probability' => $pct,
                    ];
                }
            }
            usort($probs, fn($a, $b) => $b['probability'] <=> $a['probability']);
        }

        $decRaw = $item['answer'] ?? $item['choice'] ?? $item['decision'] ?? $item['value'] ?? $item['prediction'] ?? ($probs[0]['key'] ?? '-');
        $decStr = is_bool($decRaw) ? ($decRaw ? 'true' : 'false') : (string)$decRaw;

        $conf = null;
        if (isset($item['confidence']) && is_numeric($item['confidence'])) {
            $cVal = (float)$item['confidence'];
            $conf = $cVal <= 1 ? round($cVal * 100, 1) : round($cVal, 1);
        } elseif (!empty($probs)) {
            foreach ($probs as $p) {
                if ($p['key'] === $decStr) {
                    $conf = $p['probability'];
                    break;
                }
            }
            if ($conf === null) $conf = $probs[0]['probability'];
        }

        $out[$qKey] = [
            'key'                => $qKey,
            'type'               => $qDef['type'] ?? 'choice',
            'instructions'       => $qDef['instructions'] ?? '',
            'decision'           => $decStr,
            'decision_label'     => resolveLabel($decStr, $qDef['criteria'] ?? []),
            'confidence'         => $conf,
            'needs_human_review' => ($conf !== null && $conf < $threshold),
            'probabilities'      => $probs,
        ];
    }

    return $out;
}

function resolveLabel(string $key, $criteria): string {
    if (is_array($criteria) && array_key_exists($key, $criteria)) {
        return (string)$criteria[$key];
    }
    return $key;
}

$apiKeyReady = !empty($CONFIG['api_key']) && $CONFIG['api_key'] !== 'ISI_SUMOPOD_API_KEY_ANDA_DI_SINI';
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= htmlspecialchars($CONFIG['app_name']) ?></title>
<style>
  :root {
    --bg: #f8fafc;
    --surface: #ffffff;
    --surface-alt: #f1f5f9;
    --border: #e2e8f0;
    --text: #0f172a;
    --muted: #64748b;
    --primary: #2563eb;
    --primary-hover: #1d4ed8;
    --primary-soft: #eff6ff;
    --success: #16a34a;
    --success-soft: #f0fdf4;
    --warn: #d97706;
    --warn-soft: #fffbeb;
    --danger: #dc2626;
    --danger-soft: #fef2f2;
    --radius: 12px;
    --shadow: 0 1px 3px rgba(15, 23, 42, 0.06), 0 6px 16px rgba(15, 23, 42, 0.04);
  }
  [data-theme="dark"] {
    --bg: #0b1120;
    --surface: #111827;
    --surface-alt: #1e293b;
    --border: #273449;
    --text: #f1f5f9;
    --muted: #94a3b8;
    --primary: #3b82f6;
    --primary-hover: #60a5fa;
    --primary-soft: rgba(59,130,246,0.14);
    --success-soft: rgba(22,163,74,0.14);
    --warn-soft: rgba(217,119,6,0.15);
    --danger-soft: rgba(220,38,38,0.15);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
    min-height: 100vh;
    display: flex;
  }

  /* Sidebar */
  .sidebar {
    width: 260px;
    background: var(--surface);
    border-right: 1px solid var(--border);
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    position: sticky;
    top: 0;
    height: 100vh;
  }
  .brand { padding: 4px 8px 16px; border-bottom: 1px solid var(--border); margin-bottom: 10px; }
  .brand-row { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 1.08rem; }
  .pill { font-size: 0.68rem; padding: 2px 8px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-weight: 700; }
  .brand-sub { font-size: 0.76rem; color: var(--muted); margin-top: 4px; }

  .nav-btn {
    display: flex; align-items: center; gap: 10px; width: 100%;
    padding: 10px 12px; border: none; background: transparent; color: var(--muted);
    font-size: 0.9rem; font-weight: 500; border-radius: 9px; cursor: pointer; text-align: left;
  }
  .nav-btn:hover { background: var(--surface-alt); color: var(--text); }
  .nav-btn.active { background: var(--primary-soft); color: var(--primary); font-weight: 600; }

  .sidebar-footer { margin-top: auto; padding-top: 14px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; }
  .status-box { display: flex; align-items: center; gap: 8px; font-size: 0.78rem; padding: 8px 10px; border-radius: 8px; background: var(--surface-alt); color: var(--muted); }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .dot.ok { background: var(--success); }
  .dot.err { background: var(--danger); }

  /* Main */
  .main { flex: 1; padding: 26px 32px; max-width: 1200px; width: 100%; margin: 0 auto; }
  .topbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
  .page-title { font-size: 1.38rem; font-weight: 700; }
  .page-desc { font-size: 0.87rem; color: var(--muted); margin-top: 2px; }

  /* Preset Bar */
  .preset-bar {
    display: flex; gap: 8px; flex-wrap: wrap; align-items: center;
    margin-bottom: 20px; padding: 12px 14px;
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  }
  .preset-label { font-size: 0.78rem; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; margin-right: 4px; }
  .preset-chip {
    padding: 6px 12px; border-radius: 999px; border: 1px solid var(--border);
    background: var(--bg); color: var(--text); font-size: 0.82rem; font-weight: 600;
    cursor: pointer; transition: 0.15s;
  }
  .preset-chip:hover { border-color: var(--primary); color: var(--primary); }
  .preset-chip.active { background: var(--primary); color: #fff; border-color: var(--primary); }

  .grid-2 { display: grid; grid-template-columns: 1.12fr 0.88fr; gap: 22px; align-items: start; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
  .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; gap: 8px; }
  .card-title { font-size: 0.96rem; font-weight: 700; }

  label { display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 6px; }
  textarea, input[type="text"], input[type="number"], select {
    width: 100%; padding: 9px 12px; border: 1px solid var(--border); border-radius: 8px;
    background: var(--bg); color: var(--text); font-family: inherit; font-size: 0.89rem;
  }
  textarea:focus, input:focus, select:focus { outline: none; border-color: var(--primary); }
  textarea { min-height: 96px; resize: vertical; }
  .form-group { margin-bottom: 14px; }

  .q-block {
    border: 1px solid var(--border); border-radius: 10px; padding: 14px;
    margin-bottom: 12px; background: var(--bg);
  }
  .q-block-head { display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap; }

  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    padding: 10px 15px; border-radius: 8px; border: 1px solid transparent;
    font-size: 0.88rem; font-weight: 600; cursor: pointer; transition: 0.15s;
  }
  .btn-primary { background: var(--primary); color: #fff; }
  .btn-primary:hover { background: var(--primary-hover); }
  .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  .btn-outline { background: transparent; border-color: var(--border); color: var(--text); }
  .btn-outline:hover { background: var(--surface-alt); }
  .btn-sm { padding: 6px 10px; font-size: 0.78rem; }
  .btn-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

  /* Result */
  .empty { text-align: center; padding: 48px 16px; color: var(--muted); font-size: 0.9rem; }
  .res-card {
    border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 12px; background: var(--bg);
  }
  .res-card.review { border-color: rgba(217,119,6,0.45); background: var(--warn-soft); }
  .res-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; }
  .res-key { font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--primary); }
  .res-type { font-size: 0.7rem; padding: 2px 7px; border-radius: 999px; background: var(--surface-alt); color: var(--muted); font-weight: 600; }
  .res-val { font-size: 1.2rem; font-weight: 800; margin-bottom: 4px; }
  .res-sub { font-size: 0.83rem; color: var(--muted); margin-bottom: 10px; }

  .prob-row { margin-top: 8px; }
  .prob-top { display: flex; justify-content: space-between; font-size: 0.82rem; font-weight: 600; margin-bottom: 4px; gap: 8px; }
  .bar-bg { height: 7px; background: rgba(148,163,184,0.25); border-radius: 999px; overflow: hidden; }
  .bar-fg { height: 100%; background: var(--primary); border-radius: 999px; }

  .alert { padding: 11px 13px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 12px; word-break: break-word; }
  .alert-err { background: var(--danger-soft); color: var(--danger); }
  .alert-ok { background: var(--success-soft); color: var(--success); }

  details.raw-box { margin-top: 12px; font-size: 0.8rem; }
  details.raw-box summary { cursor: pointer; color: var(--muted); font-weight: 600; }
  details.raw-box pre {
    margin-top: 6px; padding: 10px; border-radius: 8px; background: var(--bg);
    border: 1px solid var(--border); overflow-x: auto; max-height: 240px; font-size: 0.74rem;
  }

  .history-row {
    padding: 12px; border: 1px solid var(--border); border-radius: 9px; margin-bottom: 8px;
    background: var(--bg); display: flex; justify-content: space-between; align-items: center; gap: 12px;
  }
  .view { display: none; }
  .view.active { display: block; }

  .spinner { width: 15px; height: 15px; border: 2px solid rgba(255,255,255,0.35); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  @media (max-width: 920px) {
    body { flex-direction: column; }
    .sidebar { width: 100%; height: auto; position: static; flex-direction: row; flex-wrap: wrap; padding: 12px 16px; border-right: none; border-bottom: 1px solid var(--border); }
    .brand { border-bottom: none; padding: 0; margin: 0 auto 0 0; }
    .brand-sub, .sidebar-footer { display: none; }
    .nav-btn { width: auto; padding: 7px 10px; font-size: 0.82rem; }
    .main { padding: 18px 16px; }
    .grid-2 { grid-template-columns: 1fr; }
  }
</style>
</head>
<body>

<aside class="sidebar">
  <div class="brand">
    <div class="brand-row">
      <span><?= htmlspecialchars($CONFIG['app_name']) ?></span>
      <span class="pill">System 1</span>
    </div>
    <div class="brand-sub"><?= htmlspecialchars($CONFIG['app_subtitle']) ?></div>
  </div>

  <button class="nav-btn active" data-view="workspace">⚡ Workspace Keputusan</button>
  <button class="nav-btn" data-view="history">🕒 Riwayat Keputusan</button>
  <button class="nav-btn" data-view="settings">⚙️ Pengaturan API</button>

  <div class="sidebar-footer">
    <div class="status-box">
      <span class="dot <?= $apiKeyReady ? 'ok' : 'err' ?>"></span>
      <span><?= $apiKeyReady ? 'API Key Siap' : 'API Key Kosong' ?></span>
    </div>
    <button class="btn btn-outline btn-sm" id="themeBtn">🌗 Ganti Tema</button>
  </div>
</aside>

<main class="main">
  <!-- VIEW 1: WORKSPACE KEPUTUSAN UMUM -->
  <section id="view-workspace" class="view active">
    <div class="topbar">
      <div>
        <h1 class="page-title">Workspace Pengambilan Keputusan</h1>
        <p class="page-desc">Masukkan situasi/teks (<code>state</code>) dan susun satu atau beberapa keputusan (<code>choice</code>, <code>noul</code>, <code>score</code>) dalam sekali panggil.</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-outline btn-sm" id="btnAddQ">+ Tambah Pertanyaan</button>
        <button class="btn btn-outline btn-sm" id="btnClearAll">Bersihkan</button>
      </div>
    </div>

    <!-- Preset Kasus Umum -->
    <div class="preset-bar">
      <span class="preset-label">Template Kasus:</span>
      <button class="preset-chip active" data-preset="support">🎧 Triase Tiket Pelanggan</button>
      <button class="preset-chip" data-preset="moderation">🛡️ Moderasi Komentar</button>
      <button class="preset-chip" data-preset="lead">📈 Lead Scoring</button>
      <button class="preset-chip" data-preset="risk">⚠️ Evaluasi Risiko</button>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <span class="card-title">1. Input Kasus & Kriteria Keputusan</span>
        </div>

        <div class="form-group">
          <label for="stateInput">State (Teks Situasi, Pesan, Laporan, atau Data Kasus)</label>
          <textarea id="stateInput" placeholder="Masukkan teks kasus yang ingin diputuskan oleh Jev..."></textarea>
        </div>

        <div class="card-head" style="margin-top:16px; margin-bottom:10px;">
          <label style="margin:0;">Daftar Keputusan (Questions)</label>
          <button class="btn btn-outline btn-sm" id="btnAddQInline">+ Tambah</button>
        </div>
        <div id="questionsWrap"></div>

        <button class="btn btn-primary" id="btnRun" style="width:100%; margin-top:6px;">
          Jalankan Keputusan Jev
        </button>
      </div>

      <div class="card">
        <div class="card-head">
          <span class="card-title">2. Hasil Keputusan & Probabilitas</span>
          <button class="btn btn-outline btn-sm" id="btnCopyRes" style="display:none;">📋 Salin</button>
        </div>
        <div id="resultArea">
          <div class="empty">
            Pilih template di atas atau susun pertanyaan sendiri,<br>lalu klik <strong>Jalankan Keputusan Jev</strong>.
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- VIEW 2: RIWAYAT -->
  <section id="view-history" class="view">
    <div class="topbar">
      <div>
        <h1 class="page-title">Riwayat Keputusan</h1>
        <p class="page-desc">Tersimpan secara lokal di browser Anda (localStorage).</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-outline btn-sm" id="btnExport">⬇️ Ekspor JSON</button>
        <button class="btn btn-outline btn-sm" id="btnClearHist">🗑️ Hapus Semua</button>
      </div>
    </div>
    <div class="card" id="historyWrap"></div>
  </section>

  <!-- VIEW 3: PENGATURAN -->
  <section id="view-settings" class="view">
    <div class="topbar">
      <div>
        <h1 class="page-title">Pengaturan Eskalasi</h1>
        <p class="page-desc">Endpoint dan model hanya bisa diubah di bagian awal file PHP. API Key disimpan di sisi server.</p>
      </div>
    </div>

    <div class="card" style="max-width:680px;">
      <div id="setAlert"></div>
      <div class="form-group">
        <label for="setEndpoint">Endpoint URL</label>
        <input type="text" id="setEndpoint" readonly value="<?= htmlspecialchars($CONFIG['endpoint_url']) ?>">
      </div>
      <div class="form-group">
        <label for="setModel">Model</label>
        <input type="text" id="setModel" readonly value="<?= htmlspecialchars($CONFIG['model']) ?>">
      </div>
      <div class="form-group">
        <label for="setThreshold">Ambang Batas Eskalasi Manusia (%)</label>
        <input type="number" id="setThreshold" min="1" max="99" value="<?= htmlspecialchars((string)$CONFIG['escalation_threshold']) ?>">
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" id="btnSaveSet">Simpan Pengaturan Sesi</button>
        <button class="btn btn-outline" id="btnResetSet">Reset ke Default PHP</button>
      </div>
    </div>
  </section>
</main>

<script>
(() => {
  const DEFAULTS = {
    threshold: <?= json_encode($CONFIG['escalation_threshold']) ?>
  };

  // Kumpulan Template Kasus Umum
  const PRESETS = {
    support: {
      state: 'Halo admin, kartu kredit saya terpotong dua kali untuk transaksi langganan bulanan barusan (Rp250.000 x 2). Mohon segera dicek dan kembalikan dana saya hari ini juga!',
      questions: [
        {
          key: 'kategori_tiket',
          type: 'choice',
          instructions: 'Klasifikasikan tiket pelanggan ini ke departemen yang paling tepat.',
          criteria: {
            billing: 'Masalah pembayaran, tagihan ganda, atau refund',
            technical: 'Bug aplikasi, error login, atau gangguan sistem',
            account: 'Perubahan profil, paket, atau penghapusan akun',
            general: 'Pertanyaan umum seputar produk'
          }
        },
        {
          key: 'perlu_eskalasi_cepat',
          type: 'noul',
          instructions: 'Apakah tiket ini mendesak dan harus segera ditangani staf prioritas?',
          criteria: {
            true: 'Melibatkan kerugian finansial langsung, pemblokiran akses, atau nada sangat mendesak',
            false: 'Dapat masuk antrean standar tanpa dampak kritis segera'
          }
        },
        {
          key: 'tingkat_urgensi',
          type: 'score',
          instructions: 'Seberapa tinggi tingkat urgensi tiket ini?',
          criteria: ['Rendah', 'Sedang', 'Tinggi', 'Kritis']
        }
      ]
    },
    moderation: {
      state: 'Great tutorial! Btw I sell cheap followers and likes, DM me at instagram.com/fastgrowth for a discount.',
      questions: [
        {
          key: 'is_spam',
          type: 'noul',
          instructions: 'Is this comment spam or self-promotion?',
          criteria: {
            true: 'It advertises a product, service or link unrelated to the discussion',
            false: 'It is a genuine reaction or question about the content'
          }
        },
        {
          key: 'action',
          type: 'choice',
          instructions: 'What should a moderator do with this comment?',
          criteria: {
            approve: 'Publish it as is',
            review: 'Hold it for a human to check',
            remove: 'Delete it'
          }
        },
        {
          key: 'toxicity',
          type: 'score',
          instructions: 'How toxic is the language?',
          criteria: ['Friendly', 'Neutral', 'Rude', 'Abusive']
        }
      ]
    },
    lead: {
      state: 'Selamat siang, saya manajer operasional dari perusahaan logistik dengan 120 karyawan. Kami sedang mencari sistem manajemen pelatihan internal yang bisa langsung dipakai bulan depan. Bisa jadwalkan demo minggu ini?',
      questions: [
        {
          key: 'kualitas_prospek',
          type: 'score',
          instructions: 'Nilai potensi konversi prospek (lead) ini.',
          criteria: ['Dingin', 'Hangat', 'Panas', 'Siap Beli']
        },
        {
          key: 'jalur_tindak_lanjut',
          type: 'choice',
          instructions: 'Tentukan tindakan tim sales yang paling sesuai.',
          criteria: {
            enterprise_sales: 'Hubungi langsung oleh Account Executive untuk jadwal demo',
            self_serve: 'Kirim tautan uji coba mandiri dan brosur harga',
            nurture: 'Masukkan ke daftar email edukasi berkala'
          }
        },
        {
          key: 'pengambil_keputusan',
          type: 'noul',
          instructions: 'Apakah pengirim pesan terindikasi memiliki wewenang atau peran penting dalam keputusan pembelian?',
          criteria: {
            true: 'Menyebut jabatan manajerial/pimpinan atau kebutuhan skala tim/perusahaan',
            false: 'Hanya bertanya untuk keperluan pribadi atau riset awal tanpa konteks tim'
          }
        }
      ]
    },
    risk: {
      state: 'Pengajuan pengembalian dana sebesar Rp18.500.000 dari akun yang baru dibuat 2 hari lalu, menggunakan alamat pengiriman berbeda dengan pemilik kartu, dan meminta transfer ke rekening bank pihak ketiga.',
      questions: [
        {
          key: 'indikasi_fraud',
          type: 'noul',
          instructions: 'Apakah transaksi ini menunjukkan tanda-tanda penipuan (fraud)?',
          criteria: {
            true: 'Terdapat pola mencurigakan seperti akun baru, nominal besar, dan rekening pihak ketiga',
            false: 'Aktivitas wajar dan sesuai prosedur standar'
          }
        },
        {
          key: 'keputusan_sistem',
          type: 'choice',
          instructions: 'Apa langkah otomatis yang harus diambil sistem?',
          criteria: {
            approve: 'Setujui pengembalian dana otomatis',
            manual_audit: 'Tahan transaksi dan kirim ke tim audit risiko',
            block: 'Tolak dan bekukan akun sementara'
          }
        },
        {
          key: 'level_risiko',
          type: 'score',
          instructions: 'Tentukan tingkat risiko transaksi ini.',
          criteria: ['Aman', 'Rendah', 'Menengah', 'Tinggi', 'Sangat Berbahaya']
        }
      ]
    }
  };

  let lastResponse = null;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function getSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem('jev_gen_cfg') || '{}');
      return { threshold: saved.threshold ?? DEFAULTS.threshold };
    }
    catch { return Object.assign({}, DEFAULTS); }
  }

  // Navigasi & Tema
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      btn.classList.add('active');
      $('#view-' + btn.dataset.view).classList.add('active');
      if (btn.dataset.view === 'history') renderHistory();
    });
  });

  if (localStorage.getItem('jev_theme') === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('jev_theme', next);
  });

  // =========================================================
  // BUILDER PERTANYAAN (CHOICE / NOUL / SCORE)
  // =========================================================
  function criteriaHint(type) {
    if (type === 'score') return 'Criteria (1 label skala per baris, urut dari terendah ke tertinggi)';
    if (type === 'noul') return 'Criteria (format: true: ... dan false: ...)';
    return 'Criteria (format: kode: deskripsi, 1 pilihan per baris)';
  }

  function formatCriteriaToText(type, crit) {
    if (type === 'score' && Array.isArray(crit)) return crit.join('\n');
    if (crit && typeof crit === 'object') {
      return Object.entries(crit).map(([k, v]) => `${k}: ${v}`).join('\n');
    }
    return '';
  }

  function parseCriteriaFromText(type, text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (type === 'score') return lines;
    const obj = {};
    lines.forEach(line => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        obj[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    });
    return obj;
  }

  function addQuestionCard(def = null) {
    const wrap = $('#questionsWrap');
    const qKey = def?.key || ('keputusan_' + (wrap.children.length + 1));
    const qType = def?.type || 'choice';
    const qInstr = def?.instructions || '';
    const qCritText = def ? formatCriteriaToText(qType, def.criteria) : 'opsi_1: Deskripsi opsi 1\nopsi_2: Deskripsi opsi 2';

    const box = document.createElement('div');
    box.className = 'q-block';
    box.innerHTML = `
      <div class="q-block-head">
        <input type="text" class="q-key" value="${esc(qKey)}" placeholder="Nama key (tanpa spasi)" style="max-width:190px; font-weight:700;">
        <select class="q-type" style="max-width:145px;">
          <option value="choice" ${qType === 'choice' ? 'selected' : ''}>choice (pilihan)</option>
          <option value="noul" ${qType === 'noul' ? 'selected' : ''}>noul (ya/tidak)</option>
          <option value="score" ${qType === 'score' ? 'selected' : ''}>score (skala)</option>
        </select>
        <button type="button" class="btn btn-outline btn-sm q-del" style="margin-left:auto;">Hapus</button>
      </div>
      <div class="form-group" style="margin-bottom:8px;">
        <label>Instructions</label>
        <input type="text" class="q-instr" value="${esc(qInstr)}" placeholder="Instruksi keputusan untuk Jev...">
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="q-crit-label">${criteriaHint(qType)}</label>
        <textarea class="q-crit" style="min-height:76px; font-family:monospace; font-size:0.82rem;">${esc(qCritText)}</textarea>
      </div>
    `;
    box.querySelector('.q-del').addEventListener('click', () => box.remove());
    box.querySelector('.q-type').addEventListener('change', (e) => {
      const t = e.target.value;
      box.querySelector('.q-crit-label').textContent = criteriaHint(t);
      if (t === 'noul') box.querySelector('.q-crit').value = 'true: Kondisi terpenuhi\nfalse: Kondisi tidak terpenuhi';
      else if (t === 'score') box.querySelector('.q-crit').value = 'Rendah\nSedang\nTinggi';
      else box.querySelector('.q-crit').value = 'opsi_1: Deskripsi opsi 1\nopsi_2: Deskripsi opsi 2';
    });
    wrap.appendChild(box);
  }

  function loadPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    document.querySelectorAll('.preset-chip').forEach(c => c.classList.toggle('active', c.dataset.preset === name));
    $('#stateInput').value = p.state;
    $('#questionsWrap').innerHTML = '';
    p.questions.forEach(q => addQuestionCard(q));
  }

  document.querySelectorAll('.preset-chip').forEach(chip => {
    chip.addEventListener('click', () => loadPreset(chip.dataset.preset));
  });

  $('#btnAddQ').addEventListener('click', () => addQuestionCard());
  $('#btnAddQInline').addEventListener('click', () => addQuestionCard());
  $('#btnClearAll').addEventListener('click', () => {
    document.querySelectorAll('.preset-chip').forEach(c => c.classList.remove('active'));
    $('#stateInput').value = '';
    $('#questionsWrap').innerHTML = '';
    addQuestionCard();
  });

  // Muat template default saat pertama dibuka
  loadPreset('support');

  // =========================================================
  // EKSEKUSI API & RENDER HASIL
  // =========================================================
  function collectQuestions() {
    const questions = {};
    [...$('#questionsWrap').children].forEach(box => {
      const key = box.querySelector('.q-key').value.trim();
      const type = box.querySelector('.q-type').value;
      const instructions = box.querySelector('.q-instr').value.trim();
      const criteria = parseCriteriaFromText(type, box.querySelector('.q-crit').value);
      if (key && instructions) {
        questions[key] = { type, instructions, criteria };
      }
    });
    return questions;
  }

  function renderResults(data) {
    const cards = Object.values(data.results || {}).map(r => {
      const confHtml = r.confidence !== null
        ? `<span style="font-size:0.8rem; font-weight:700; color:${r.needs_human_review ? 'var(--warn)' : 'var(--success)'};">${r.confidence}% ${r.needs_human_review ? '(Tinjau Manusia)' : ''}</span>`
        : '';

      const probsHtml = (r.probabilities || []).map(p => `
        <div class="prob-row">
          <div class="prob-top">
            <span>${esc(p.key)}${p.label !== p.key ? ' — ' + esc(p.label) : ''}</span>
            <span>${p.probability}%</span>
          </div>
          <div class="bar-bg"><div class="bar-fg" style="width:${Math.min(100, Math.max(0, p.probability))}%"></div></div>
        </div>
      `).join('');

      return `
        <div class="res-card ${r.needs_human_review ? 'review' : ''}">
          <div class="res-head">
            <span class="res-key">${esc(r.key)}</span>
            <div><span class="res-type">${esc(r.type)}</span> ${confHtml}</div>
          </div>
          <div class="res-val">${esc(r.decision)}${r.decision_label && r.decision_label !== r.decision ? ' — ' + esc(r.decision_label) : ''}</div>
          ${r.instructions ? `<div class="res-sub">${esc(r.instructions)}</div>` : ''}
          ${probsHtml}
        </div>
      `;
    }).join('');

    $('#resultArea').innerHTML = `
      <div style="font-size:0.78rem; color:var(--muted); margin-bottom:10px;">
        Latensi: <strong>${data.latency_ms} ms</strong> • Ambang Batas Eskalasi: <strong>${data.threshold}%</strong>
      </div>
      ${cards}
      <details class="raw-box">
        <summary>Lihat Respons JSON Mentah</summary>
        <pre>${esc(JSON.stringify(data.raw, null, 2))}</pre>
      </details>
      <details class="raw-box">
        <summary>Lihat Payload Request yang Dikirim</summary>
        <pre>${esc(JSON.stringify(data.sent_payload, null, 2))}</pre>
      </details>
    `;
  }

  $('#btnRun').addEventListener('click', async () => {
    const state = $('#stateInput').value.trim();
    const questions = collectQuestions();

    if (!state || Object.keys(questions).length === 0) {
      $('#resultArea').innerHTML = `<div class="alert alert-err">Isi teks kasus (state) dan minimal satu pertanyaan valid.</div>`;
      return;
    }

    const btn = $('#btnRun');
    const prev = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Menghubungi Jev...`;
    $('#btnCopyRes').style.display = 'none';

    try {
      const res = await fetch('?api=decide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, questions, override: getSettings() })
      });
      const json = await res.json();

      if (!res.ok || json.error) {
        $('#resultArea').innerHTML = `
          <div class="alert alert-err"><strong>Gagal:</strong> ${esc(json.error || 'Terjadi kesalahan')}</div>
          ${json.sent_payload ? `<details class="raw-box"><summary>Payload yang dikirim</summary><pre>${esc(JSON.stringify(json.sent_payload, null, 2))}</pre></details>` : ''}
          ${json.raw ? `<details class="raw-box"><summary>Respons mentah server</summary><pre>${esc(typeof json.raw === 'string' ? json.raw : JSON.stringify(json.raw, null, 2))}</pre></details>` : ''}
        `;
        return;
      }

      lastResponse = json;
      renderResults(json);
      $('#btnCopyRes').style.display = 'inline-flex';

      const hist = JSON.parse(localStorage.getItem('jev_gen_hist') || '[]');
      hist.unshift({ id: Date.now(), time: new Date().toLocaleString('id-ID'), state, questions, response: json });
      localStorage.setItem('jev_gen_hist', JSON.stringify(hist.slice(0, 50)));
    } catch (err) {
      $('#resultArea').innerHTML = `<div class="alert alert-err"><strong>Error Jaringan:</strong> ${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = prev;
    }
  });

  $('#btnCopyRes').addEventListener('click', () => {
    if (!lastResponse) return;
    const lines = Object.values(lastResponse.results || {}).map(r =>
      `${r.key}: ${r.decision}${r.confidence !== null ? ' (' + r.confidence + '%)' : ''}`
    );
    navigator.clipboard.writeText(lines.join('\n')).then(() => alert('Ringkasan keputusan berhasil disalin!'));
  });

  // =========================================================
  // RIWAYAT & PENGATURAN
  // =========================================================
  function renderHistory() {
    const list = JSON.parse(localStorage.getItem('jev_gen_hist') || '[]');
    const wrap = $('#historyWrap');
    if (!list.length) {
      wrap.innerHTML = `<div class="empty">Belum ada riwayat keputusan tersimpan.</div>`;
      return;
    }
    wrap.innerHTML = list.map(item => {
      const summary = Object.values(item.response.results || {}).map(r => `${r.key}: ${r.decision}`).join(' | ');
      return `
        <div class="history-row">
          <div>
            <div style="font-weight:600; font-size:0.9rem;">${esc(item.state.slice(0, 120))}${item.state.length > 120 ? '...' : ''}</div>
            <div style="font-size:0.78rem; color:var(--muted);">${esc(item.time)} • <strong>${esc(summary)}</strong></div>
          </div>
          <button class="btn btn-outline btn-sm" data-open="${item.id}">Buka</button>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('[data-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = list.find(x => String(x.id) === btn.dataset.open);
        if (!item) return;
        document.querySelector('.nav-btn[data-view="workspace"]').click();
        $('#stateInput').value = item.state;
        $('#questionsWrap').innerHTML = '';
        Object.entries(item.questions || {}).forEach(([k, v]) => addQuestionCard({ key: k, ...v }));
        lastResponse = item.response;
        renderResults(item.response);
        $('#btnCopyRes').style.display = 'inline-flex';
      });
    });
  }

  $('#btnClearHist').addEventListener('click', () => {
    if (confirm('Hapus seluruh riwayat?')) {
      localStorage.removeItem('jev_gen_hist');
      renderHistory();
    }
  });

  $('#btnExport').addEventListener('click', () => {
    const blob = new Blob([localStorage.getItem('jev_gen_hist') || '[]'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'riwayat-jev-studio.json';
    a.click();
  });

  const initCfg = getSettings();
  $('#setThreshold').value = initCfg.threshold;

  $('#btnSaveSet').addEventListener('click', () => {
    localStorage.setItem('jev_gen_cfg', JSON.stringify({
      threshold: Number($('#setThreshold').value) || 75
    }));
    $('#setAlert').innerHTML = `<div class="alert alert-ok">Pengaturan sesi berhasil disimpan.</div>`;
  });

  $('#btnResetSet').addEventListener('click', () => {
    localStorage.removeItem('jev_gen_cfg');
    $('#setThreshold').value = DEFAULTS.threshold;
    $('#setAlert').innerHTML = `<div class="alert alert-ok">Dikembalikan ke default PHP.</div>`;
  });
})();
</script>
</body>
</html>