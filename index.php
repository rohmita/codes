<?php
/**
 * Beranda otomatis untuk aplikasi interaktif HTML.
 *
 * - Memindai folder tempat file ini berada dan hanya menampilkan file *.html
 *   (file lain diabaikan; index.html juga diabaikan).
 * - Nama di kartu = nama file tanpa ".html"; "-" dan "_" ditulis sebagai spasi.
 * - Thumbnail = file PNG bernama sama (mis. Simetri.html -> Simetri.png).
 *   Jika PNG tidak ada, tampil placeholder.
 * - Gaya mengikuti sistem desain "stemsim" milik aplikasi, termasuk tema
 *   terang/gelap yang disimpan dengan kunci yang sama ('stemsim-theme').
 */

// ---------- Pengaturan ----------
$SITE_TITLE = 'Beranda';
$SITE_SUB   = 'Aplikasi Interaktif';
$EXCLUDE    = ['index.html', 'index.htm'];   // file HTML yang tidak ditampilkan

// ---------- Pindai file ----------
$dir  = __DIR__;
$apps = [];

foreach (scandir($dir) ?: [] as $file) {
    if ($file === '.' || $file === '..' || $file[0] === '.') continue;
    $path = $dir . DIRECTORY_SEPARATOR . $file;
    if (!is_file($path)) continue;
    if (strtolower(pathinfo($file, PATHINFO_EXTENSION)) !== 'html') continue;
    if (in_array(strtolower($file), $EXCLUDE, true)) continue;

    $base = pathinfo($file, PATHINFO_FILENAME);

    // Nama tampil: "-" dan "_" jadi spasi, spasi ganda dirapikan.
    $name = trim(preg_replace('/\s+/u', ' ', str_replace(['-', '_'], ' ', $base)));
    if ($name === '') $name = $base;

    // Thumbnail PNG bernama sama (cek juga huruf besar .PNG).
    $thumb = null;
    foreach (['.png', '.PNG', '.Png'] as $ext) {
        if (is_file($dir . DIRECTORY_SEPARATOR . $base . $ext)) {
            $thumb = $base . $ext;
            break;
        }
    }

    $mtime  = filemtime($path) ?: 0;
    $apps[] = [
        'file'  => $file,
        'name'  => $name,
        'thumb' => $thumb,
        'tver'  => $thumb ? (filemtime($dir . DIRECTORY_SEPARATOR . $thumb) ?: 0) : 0,
        'mtime' => $mtime,
    ];
}

usort($apps, fn($a, $b) => strnatcasecmp($a['name'], $b['name']));
$total = count($apps);

// ---------- Bantuan ----------
function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function url($file) { return rawurlencode($file); }

/** Inisial untuk placeholder: huruf depan dua kata pertama. */
function initials($name) {
    $words = preg_split('/\s+/u', $name, -1, PREG_SPLIT_NO_EMPTY);
    $out = '';
    foreach (array_slice($words, 0, 2) as $w) $out .= mb_strtoupper(mb_substr($w, 0, 1, 'UTF-8'), 'UTF-8');
    return $out !== '' ? $out : '?';
}

/** Warna placeholder tetap per nama (biru, oranye, ungu, hijau, merah muda). */
function tone($name) { return abs(crc32($name)) % 5; }

$BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tgl($ts) {
    global $BULAN;
    return $ts ? date('j', $ts) . ' ' . $BULAN[(int)date('n', $ts) - 1] . ' ' . date('Y', $ts) : '';
}
?>
<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($SITE_TITLE . ' · ' . $SITE_SUB) ?></title>
<script>
/* Tema dipasang sebelum halaman dilukis. Kunci sama dengan semua aplikasi. */
(function () {
  var t = null;
  try { t = localStorage.getItem('stemsim-theme'); } catch (e) {}
  document.documentElement.dataset.theme = (t === 'dark') ? 'dark' : 'light';
})();
</script>
<style>
/* =========================================================
   1. TOKEN DESAIN (sama dengan aplikasi)
   ========================================================= */
:root {
  --font-ui: ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  --font-num: ui-monospace, "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace;
  --radius: 20px;
  --gap: 12px;
  --tap: 48px;
  --side-w: 310px;
}
[data-theme="light"] {
  --bg-app: #eaf2fb;
  --bg-panel: rgba(255, 255, 255, 0.92);
  --border-panel: rgba(15, 23, 42, 0.12);
  --text-primary: #0f172a;
  --text-secondary: #334155;
  --accent: #0369a1;
  --accent-soft: #e0f2fe;
  --on-accent: #ffffff;
  --go: #15803d;
  --on-go: #ffffff;
  --track: #cbd5e1;
  --star: #d97706;
  --shadow: 0 6px 24px rgba(15, 23, 42, 0.10);
  --shadow-hi: 0 14px 34px rgba(3, 105, 161, 0.20);
  --cv-bg: #f8fafc;
  --cv-grid: rgba(15, 23, 42, 0.07);
  --cv-guide: #7c3aed;
  --scrim: rgba(15, 23, 42, 0.40);
  /* pasangan isi + tepi untuk placeholder */
  --t0: #60a5fa; --t0e: #1d4ed8;
  --t1: #f59e0b; --t1e: #b45309;
  --t2: #8b5cf6; --t2e: #5b21b6;
  --t3: #4ade80; --t3e: #15803d;
  --t4: #fb7185; --t4e: #be123c;
}
[data-theme="dark"] {
  --bg-app: #070b14;
  --bg-panel: rgba(15, 23, 42, 0.88);
  --border-panel: rgba(148, 163, 184, 0.25);
  --text-primary: #f8fafc;
  --text-secondary: #cbd5e1;
  --accent: #38bdf8;
  --accent-soft: rgba(56, 189, 248, 0.16);
  --on-accent: #04121f;
  --go: #22c55e;
  --on-go: #052e14;
  --track: #334155;
  --star: #fbbf24;
  --shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
  --shadow-hi: 0 14px 34px rgba(0, 0, 0, 0.6);
  --cv-bg: #0b1220;
  --cv-grid: rgba(148, 163, 184, 0.09);
  --cv-guide: #c4b5fd;
  --scrim: rgba(0, 0, 0, 0.55);
  --t0: #3b82f6; --t0e: #bfdbfe;
  --t1: #fbbf24; --t1e: #fef3c7;
  --t2: #a78bfa; --t2e: #ede9fe;
  --t3: #22c55e; --t3e: #dcfce7;
  --t4: #fb7185; --t4e: #ffe4e6;
}

/* =========================================================
   2. TATA LETAK
   ========================================================= */
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; height: 100%; }
body {
  font-family: var(--font-ui);
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  background: var(--bg-app);
  -webkit-tap-highlight-color: transparent;
}
.app {
  height: 100vh; height: 100dvh;
  display: flex; flex-direction: column; gap: var(--gap);
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
           max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
}
.main {
  flex: 1 1 auto; min-height: 0;
  display: grid; grid-template-columns: var(--side-w) minmax(0, 1fr); gap: var(--gap);
}

/* =========================================================
   3. KOMPONEN DASAR
   ========================================================= */
.glass {
  background: var(--bg-panel);
  border: 1px solid var(--border-panel);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}
@supports ((backdrop-filter: blur(8px)) or (-webkit-backdrop-filter: blur(8px))) {
  .glass { -webkit-backdrop-filter: blur(10px) saturate(1.2); backdrop-filter: blur(10px) saturate(1.2); }
}
.ico { width: 24px; height: 24px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.btn {
  position: relative;
  min-width: var(--tap); min-height: var(--tap);
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 0 16px; border-radius: 14px;
  border: 2px solid var(--border-panel);
  background: var(--bg-panel); color: var(--text-primary);
  font: 800 17px/1 var(--font-ui); text-decoration: none;
  cursor: pointer; user-select: none;
  transition: transform .12s ease, background-color .2s ease, border-color .2s ease;
}
.btn:hover { border-color: var(--accent); }
.btn:active { transform: scale(.96); }
.btn-icon { width: var(--tap); padding: 0; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }

/* Header */
.topbar { display: flex; align-items: center; gap: 10px; padding: 8px; flex-wrap: wrap; }
.title { display: flex; align-items: center; gap: 10px; font-size: 22px; font-weight: 800; padding-left: 6px; white-space: nowrap; }
.title .logo { width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center; background: var(--t0); color: #fff; }
.title small { font-size: 15px; color: var(--text-secondary); font-weight: 700; }
.search {
  flex: 1 1 260px; max-width: 520px; margin: 0 auto;
  display: flex; align-items: center; gap: 8px;
  min-height: var(--tap); padding: 0 6px 0 16px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent);
  border: 2px solid transparent; transition: border-color .2s ease;
}
.search:focus-within { border-color: var(--accent); }
.search input {
  flex: 1; min-width: 0; height: 44px; border: 0; outline: 0; background: transparent;
  color: var(--text-primary); font: 800 17px var(--font-ui);
}
.search input::placeholder { color: var(--text-secondary); opacity: .75; }
.search input::-webkit-search-cancel-button { display: none; }
.search .clear { width: 36px; height: 36px; border: 0; border-radius: 999px; background: transparent; color: var(--accent); cursor: pointer; display: grid; place-items: center; }
.search .clear:hover { background: var(--bg-panel); }
.search kbd { font: 800 13px var(--font-num); padding: 3px 8px; border-radius: 8px; border: 2px solid var(--border-panel); color: var(--text-secondary); }
.tools-right { display: flex; gap: 8px; }
#btnMenu { display: none; }

/* Segmen (seperti Lipat/Putar) */
.seg { display: inline-flex; gap: 4px; padding: 4px; border-radius: 999px; background: var(--accent-soft); }
.seg button {
  min-height: 40px; padding: 0 16px;
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; border-radius: 999px; background: transparent;
  color: var(--text-secondary); font: 800 16px var(--font-ui); cursor: pointer;
}
.seg button .ico { width: 20px; height: 20px; }
.seg button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); }

/* =========================================================
   4. SIDEBAR
   ========================================================= */
.side { min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.side-head { display: flex; align-items: center; gap: 8px; padding: 14px 16px 10px; font-size: 19px; font-weight: 800; }
.side-head .ico { color: var(--accent); }
.count {
  margin-left: auto; min-width: 30px; height: 28px; padding: 0 8px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 999px; background: var(--accent); color: var(--on-accent);
  font: 800 15px/1 var(--font-num);
}
.side-list { list-style: none; margin: 0; padding: 4px 8px 12px; overflow-y: auto; flex: 1; scrollbar-width: thin; }
.side-list li + li { margin-top: 4px; }
.side-link {
  display: flex; align-items: center; gap: 12px;
  min-height: 56px; padding: 6px 10px 6px 6px; border-radius: 14px;
  color: var(--text-primary); text-decoration: none;
  border: 2px solid transparent; transition: background-color .15s ease, border-color .15s ease;
}
.side-link:hover { background: var(--accent-soft); }
.side-link.active { background: var(--accent-soft); border-color: var(--accent); }
.side-link .mini {
  width: 44px; height: 44px; flex: none; border-radius: 12px; overflow: hidden;
  display: grid; place-items: center; font: 800 15px var(--font-ui);
  border: 2px solid var(--border-panel);
}
.side-link .mini img { width: 100%; height: 100%; object-fit: cover; display: block; }
.side-link .nm { flex: 1; min-width: 0; font-size: 16px; line-height: 1.25; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.side-link .go { width: 20px; height: 20px; color: var(--accent); opacity: 0; transform: translateX(-4px); transition: .15s ease; }
.side-link:hover .go, .side-link:focus-visible .go { opacity: 1; transform: none; }
.side-foot { padding: 10px 16px 14px; border-top: 1px solid var(--border-panel); font-size: 14px; color: var(--text-secondary); display: flex; align-items: center; gap: 8px; }
.side-foot .ico { width: 18px; height: 18px; }

/* =========================================================
   5. PANGGUNG (kanvas berkisi) + KARTU
   ========================================================= */
.stage {
  position: relative; min-height: 0; overflow-y: auto;
  border-radius: var(--radius); border: 1px solid var(--border-panel); box-shadow: var(--shadow);
  background-color: var(--cv-bg);
  background-image:
    linear-gradient(var(--cv-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--cv-grid) 1px, transparent 1px);
  background-size: 22px 22px;
  background-attachment: local;
  scrollbar-width: thin;
}
.stage-inner { padding: 16px; }
.bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.chip { display: inline-flex; align-items: center; gap: 10px; padding: 8px 14px; border-radius: 16px; border: 2px solid var(--border-panel); }
.chip .ico { width: 26px; height: 26px; color: var(--accent); }
.num { font: 800 24px var(--font-num); font-variant-numeric: tabular-nums; }
.unit { font-size: 16px; color: var(--text-secondary); }
.bar .seg { margin-left: auto; box-shadow: var(--shadow); }

.grid {
  display: grid; gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
}
.card {
  position: relative; display: flex; flex-direction: column;
  color: inherit; text-decoration: none; overflow: hidden;
  transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
  animation: rise .4s ease both;
}
.card:hover { transform: translateY(-4px); box-shadow: var(--shadow-hi); border-color: var(--accent); }
.card:active { transform: translateY(-1px) scale(.99); }
.thumb {
  position: relative; aspect-ratio: 16 / 10; overflow: hidden;
  background-color: var(--cv-bg);
  background-image:
    linear-gradient(var(--cv-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--cv-grid) 1px, transparent 1px);
  background-size: 14px 14px;
  border-bottom: 1px solid var(--border-panel);
}
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .35s ease; }
.card:hover .thumb img { transform: scale(1.04); }

/* Placeholder: bangun berwarna + garis bantu ungu, senada dengan kanvas aplikasi */
.ph { position: absolute; inset: 0; display: grid; place-items: center; }
.ph svg { width: 62%; height: 78%; overflow: visible; }
.ph .shape { stroke-width: 3; stroke-linejoin: round; }
.ph .guide { stroke: var(--cv-guide); stroke-width: 2.5; stroke-dasharray: 7 6; stroke-linecap: round; fill: none; }
.ph .knob { fill: var(--cv-bg); stroke: var(--cv-guide); stroke-width: 4; }
.ph .ini { font: 800 30px var(--font-ui); fill: #fff; paint-order: stroke; stroke-width: 4; }
.ph-tag {
  position: absolute; left: 10px; top: 10px; padding: 4px 10px; border-radius: 999px;
  font-size: 13px; color: var(--text-secondary); background: var(--bg-panel); border: 1px solid var(--border-panel);
}
<?php for ($i = 0; $i < 5; $i++): ?>
.tone-<?= $i ?> .shape { fill: var(--t<?= $i ?>); stroke: var(--t<?= $i ?>e); }
.tone-<?= $i ?> .ini { stroke: var(--t<?= $i ?>e); }
.mini.tone-<?= $i ?> { background: var(--t<?= $i ?>); color: #fff; border-color: var(--t<?= $i ?>e); }
<?php endfor; ?>

.card-body { display: flex; align-items: center; gap: 10px; padding: 12px 12px 12px 16px; }
.card-name { flex: 1; min-width: 0; margin: 0; font-size: 18px; font-weight: 800; line-height: 1.25; overflow-wrap: break-word; hyphens: auto; }
.card-meta { display: block; margin-top: 4px; font-size: 13px; color: var(--text-secondary); font-weight: 700; }
.open {
  flex: none; width: 48px; height: 48px; border-radius: 999px;
  display: grid; place-items: center; background: var(--go); color: var(--on-go);
  box-shadow: 0 6px 18px rgba(21, 128, 61, .30); transition: transform .18s ease;
}
.card:hover .open { transform: scale(1.08); }

mark { background: rgba(217, 119, 6, .28); color: inherit; border-radius: 4px; padding: 0 1px; }

/* Kosong */
.empty { display: grid; place-items: center; text-align: center; gap: 10px; padding: 60px 20px; }
.empty .big { width: 72px; height: 72px; border-radius: 22px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent); }
.empty .big .ico { width: 40px; height: 40px; }
.empty p { margin: 0; font-size: 20px; font-weight: 800; }
.empty span { color: var(--text-secondary); }
.empty code { font-family: var(--font-num); background: var(--accent-soft); padding: 2px 8px; border-radius: 8px; }
.side-empty { padding: 16px; color: var(--text-secondary); text-align: center; }

@keyframes rise { from { opacity: 0; transform: translateY(10px); } }

/* =========================================================
   6. RESPONSIF
   ========================================================= */
@media (max-width: 980px) { :root { --side-w: 270px; } }
@media (max-width: 820px) {
  .main { grid-template-columns: 1fr; }
  #btnMenu { display: inline-flex; }
  .side {
    position: fixed; z-index: 30; top: 12px; bottom: 12px; left: 12px;
    width: min(330px, calc(100vw - 48px));
    transform: translateX(calc(-100% - 24px)); transition: transform .25s ease;
    background: var(--bg-panel);
  }
  .side.is-open { transform: none; }
  .scrim { position: fixed; inset: 0; z-index: 25; background: var(--scrim); opacity: 0; pointer-events: none; transition: opacity .25s ease; }
  .scrim.show { opacity: 1; pointer-events: auto; }
}
@media (max-width: 640px) {
  .search { order: 3; flex-basis: 100%; max-width: none; }
  .search kbd { display: none; }
  .title { font-size: 19px; margin-right: auto; }
  .title small { display: none; }
  .grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
  .card-name { font-size: 16px; }
  .card-body { padding: 10px; }
  .open { width: 40px; height: 40px; }
  .ph-tag { display: none; }
  .bar .seg { margin-left: 0; }
}
@media (max-width: 420px) {
  .seg button .lbl { display: none; }
  .grid { grid-template-columns: 1fr 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
[hidden] { display: none !important; }
.scrim { display: none; }
@media (max-width: 820px) { .scrim { display: block; } }
</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <symbol id="i-home" viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></symbol>
    <symbol id="i-apps" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></symbol>
    <symbol id="i-list" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></symbol>
    <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></symbol>
    <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></symbol>
    <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></symbol>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></symbol>
    <symbol id="i-az" viewBox="0 0 24 24"><path d="M3 18l3.5-10L10 18M4.2 14.5h4.6"/><path d="M13 8h7l-7 10h7"/></symbol>
    <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
    <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>
    <symbol id="i-folder" viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></symbol>
  </defs>
</svg>

<div class="app">
  <!-- HEADER -->
  <header class="topbar glass">
    <button class="btn btn-icon" id="btnMenu" type="button" aria-label="Daftar aplikasi" aria-controls="side" aria-expanded="false"><svg class="ico"><use href="#i-menu"/></svg></button>
    <div class="title">
      <span class="logo" aria-hidden="true"><svg class="ico"><use href="#i-home"/></svg></span>
      <span><?= e($SITE_TITLE) ?></span>
      <small>· <?= e($SITE_SUB) ?></small>
    </div>

    <label class="search" for="q">
      <svg class="ico" aria-hidden="true"><use href="#i-search"/></svg>
      <input id="q" type="search" placeholder="Cari aplikasi…" autocomplete="off" aria-label="Cari aplikasi">
      <kbd aria-hidden="true">/</kbd>
      <button class="clear" type="button" id="qClear" aria-label="Hapus pencarian" hidden><svg class="ico"><use href="#i-x"/></svg></button>
    </label>

    <div class="tools-right">
      <button class="btn btn-icon" id="btnTheme" type="button" aria-label="Ganti tema" title="Terang / Gelap"><svg class="ico"><use href="#i-moon"/></svg></button>
    </div>
  </header>

  <div class="main">
    <!-- SIDEBAR -->
    <aside class="side glass" id="side" aria-label="Daftar aplikasi">
      <div class="side-head">
        <svg class="ico"><use href="#i-list"/></svg>
        <span>Daftar Aplikasi</span>
        <span class="count" id="sideCount"><?= $total ?></span>
      </div>
      <ul class="side-list" id="sideList">
        <?php foreach ($apps as $a): $t = tone($a['name']); ?>
        <li data-name="<?= e(mb_strtolower($a['name'], 'UTF-8')) ?>" data-mtime="<?= $a['mtime'] ?>">
          <a class="side-link" href="<?= e(url($a['file'])) ?>" title="<?= e($a['file']) ?>">
            <?php if ($a['thumb']): ?>
              <span class="mini"><img src="<?= e(url($a['thumb'])) ?>?v=<?= $a['tver'] ?>" alt="" loading="lazy"></span>
            <?php else: ?>
              <span class="mini tone-<?= $t ?>" aria-hidden="true"><?= e(initials($a['name'])) ?></span>
            <?php endif; ?>
            <span class="nm" data-label><?= e($a['name']) ?></span>
            <svg class="ico go" aria-hidden="true"><use href="#i-arrow"/></svg>
          </a>
        </li>
        <?php endforeach; ?>
      </ul>
      <div class="side-empty" id="sideEmpty" <?= $total ? 'hidden' : '' ?>>Tidak ada yang cocok.</div>
      <div class="side-foot"><svg class="ico"><use href="#i-folder"/></svg><span><?= $total ?> file HTML</span></div>
    </aside>

    <!-- KARTU -->
    <main class="stage" id="stage">
      <div class="stage-inner">
        <div class="bar">
          <div class="chip glass" aria-live="polite">
            <svg class="ico"><use href="#i-apps"/></svg>
            <span class="num" id="shown"><?= $total ?></span>
            <span class="unit">aplikasi</span>
          </div>
          <div class="seg" role="group" aria-label="Urutkan">
            <button type="button" data-sort="az" aria-pressed="true"><svg class="ico"><use href="#i-az"/></svg><span class="lbl">A–Z</span></button>
            <button type="button" data-sort="new" aria-pressed="false"><svg class="ico"><use href="#i-clock"/></svg><span class="lbl">Terbaru</span></button>
          </div>
        </div>

        <?php if ($total): ?>
        <div class="grid" id="grid">
          <?php foreach ($apps as $i => $a): $t = tone($a['name']); ?>
          <a class="card glass" href="<?= e(url($a['file'])) ?>"
             data-name="<?= e(mb_strtolower($a['name'], 'UTF-8')) ?>" data-mtime="<?= $a['mtime'] ?>"
             style="animation-delay: <?= min($i, 12) * 35 ?>ms" aria-label="Buka <?= e($a['name']) ?>">
            <div class="thumb">
              <?php if ($a['thumb']): ?>
                <img src="<?= e(url($a['thumb'])) ?>?v=<?= $a['tver'] ?>" alt="" loading="lazy" decoding="async">
              <?php else: ?>
                <div class="ph tone-<?= $t ?>" aria-hidden="true">
                  <svg viewBox="0 0 200 120">
                    <?php switch (abs(crc32($a['file'])) % 4):
                      case 0: ?><rect class="shape" x="62" y="22" width="76" height="76" rx="4"/><?php break;
                      case 1: ?><polygon class="shape" points="100,16 150,102 50,102"/><?php break;
                      case 2: ?><polygon class="shape" points="100,12 152,40 152,88 100,116 48,88 48,40"/><?php break;
                      default: ?><polygon class="shape" points="100,14 146,60 100,106 54,60"/><?php endswitch; ?>
                    <line class="guide" x1="24" y1="60" x2="176" y2="60"/>
                    <circle class="knob" cx="24" cy="60" r="8"/><circle class="knob" cx="176" cy="60" r="8"/>
                    <text class="ini" x="100" y="71" text-anchor="middle"><?= e(initials($a['name'])) ?></text>
                  </svg>
                  <span class="ph-tag">Belum ada gambar</span>
                </div>
              <?php endif; ?>
            </div>
            <div class="card-body">
              <h2 class="card-name"><span data-label><?= e($a['name']) ?></span>
                <span class="card-meta"><?= e(tgl($a['mtime'])) ?></span></h2>
              <span class="open" aria-hidden="true"><svg class="ico"><use href="#i-play"/></svg></span>
            </div>
          </a>
          <?php endforeach; ?>
        </div>
        <div class="empty" id="noMatch" hidden>
          <div class="big"><svg class="ico"><use href="#i-search"/></svg></div>
          <p>Aplikasi tidak ditemukan</p>
          <span>Coba kata lain.</span>
        </div>
        <?php else: ?>
        <div class="empty">
          <div class="big"><svg class="ico"><use href="#i-folder"/></svg></div>
          <p>Belum ada aplikasi</p>
          <span>Taruh file <code>.html</code> (dan gambar <code>.png</code> bernama sama) di folder ini.</span>
        </div>
        <?php endif; ?>
      </div>
    </main>
  </div>
</div>
<div class="scrim" id="scrim"></div>

<script>
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---- Tema (kunci sama dengan aplikasi) ---- */
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    store.set('stemsim-theme', t);
    $('btnTheme').querySelector('use').setAttribute('href', t === 'dark' ? '#i-sun' : '#i-moon');
  }
  applyTheme(document.documentElement.dataset.theme);
  $('btnTheme').addEventListener('click', function () {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  var grid = $('grid');
  var cards = grid ? Array.prototype.slice.call(grid.children) : [];
  var items = Array.prototype.slice.call($('sideList').children);

  /* ---- Pencarian + sorot ---- */
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function highlight(el, q) {
    var label = el.querySelector('[data-label]');
    if (!label.dataset.raw) label.dataset.raw = label.textContent;
    var raw = label.dataset.raw;
    if (!q) { label.textContent = raw; return; }
    var i = raw.toLowerCase().indexOf(q);
    label.innerHTML = i < 0 ? esc(raw)
      : esc(raw.slice(0, i)) + '<mark>' + esc(raw.slice(i, i + q.length)) + '</mark>' + esc(raw.slice(i + q.length));
  }
  function filter() {
    var q = $('q').value.trim().toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
    var n = 0;
    cards.forEach(function (c) { var ok = c.dataset.name.indexOf(q) > -1; c.hidden = !ok; if (ok) n++; highlight(c, q); });
    var m = 0;
    items.forEach(function (li) { var ok = li.dataset.name.indexOf(q) > -1; li.hidden = !ok; if (ok) m++; highlight(li, q); });
    $('shown').textContent = grid ? n : 0;
    $('sideCount').textContent = m;
    if ($('noMatch')) $('noMatch').hidden = n > 0;
    $('sideEmpty').hidden = m > 0;
    $('qClear').hidden = !q;
  }
  $('q').addEventListener('input', filter);
  $('q').addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $('q').value = ''; filter(); }
    if (e.key === 'Enter') { var first = cards.filter(function (c) { return !c.hidden; })[0]; if (first) location.href = first.href; }
  });
  $('qClear').addEventListener('click', function () { $('q').value = ''; filter(); $('q').focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== $('q')) { e.preventDefault(); $('q').focus(); }
  });

  /* ---- Urutan A–Z / Terbaru (diingat) ---- */
  function sortBy(mode) {
    var cmp = mode === 'new'
      ? function (a, b) { return b.dataset.mtime - a.dataset.mtime; }
      : function (a, b) { return a.dataset.name.localeCompare(b.dataset.name, 'id', { numeric: true }); };
    if (grid) cards.slice().sort(cmp).forEach(function (c) { grid.appendChild(c); });
    var ul = $('sideList');
    items.slice().sort(cmp).forEach(function (li) { ul.appendChild(li); });
    document.querySelectorAll('[data-sort]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.sort === mode)); });
    store.set('beranda-sort', mode);
  }
  document.querySelectorAll('[data-sort]').forEach(function (b) {
    b.addEventListener('click', function () { sortBy(b.dataset.sort); });
  });
  if (store.get('beranda-sort') === 'new') sortBy('new');

  /* ---- Sorot di sidebar kartu yang sedang disentuh ---- */
  cards.forEach(function (c) {
    function on(v) {
      items.forEach(function (li) {
        var a = li.querySelector('a');
        var hit = v && a.getAttribute('href') === c.getAttribute('href');
        a.classList.toggle('active', hit);
        if (hit && window.innerWidth > 820) a.scrollIntoView({ block: 'nearest' });
      });
    }
    c.addEventListener('mouseenter', function () { on(true); });
    c.addEventListener('mouseleave', function () { on(false); });
    c.addEventListener('focus', function () { on(true); });
    c.addEventListener('blur', function () { on(false); });
  });

  /* ---- Laci sidebar di layar kecil ---- */
  function drawer(open) {
    $('side').classList.toggle('is-open', open);
    $('scrim').classList.toggle('show', open);
    $('btnMenu').setAttribute('aria-expanded', String(open));
  }
  $('btnMenu').addEventListener('click', function () { drawer(!$('side').classList.contains('is-open')); });
  $('scrim').addEventListener('click', function () { drawer(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') drawer(false); });

  /* ---- Gambar rusak -> sembunyikan saja (latar kisi tetap tampil) ---- */
  document.querySelectorAll('img').forEach(function (img) {
    img.addEventListener('error', function () { img.style.visibility = 'hidden'; });
  });
})();
</script>
</body>
</html>
