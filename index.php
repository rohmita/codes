<?php
declare(strict_types=1);

/**
 * Beranda Aplikasi Interaktif
 * Otomatis memindai file .html di direktori yang sama.
 *
 * - Nama file jadi judul:  SD-Siklus_Air.html  →  "Siklus Air", jenjang "SD"
 * - Gambar sampul (opsional): simpan gambar bernama sama, mis. SD-Siklus_Air.png
 * - index.html dilewati supaya beranda tidak mendaftarkan dirinya sendiri
 */

const JENJANG = ['PAUD', 'TK', 'SD', 'MI', 'SMP', 'MTs', 'SMA', 'MA', 'SMK'];
const JUMLAH_WARNA = 6;

/* Gambar sampul bawaan dipilih dari kata pada judul; yang cocok pertama dipakai. */
const MOTIF = [
    'pecahan' => 'pecahan|persen|desimal|peluang',
    'rasio'   => 'rasio|perbandingan|senilai|skala|campuran',
    'timbang' => 'timbangan|aljabar|persamaan|berat|massa',
    'simetri' => 'simetri|lipat|putar|cermin|pencerminan|transformasi',
    'air'     => 'air|hujan|cuaca|awan|laut|siklus',
    'jam'     => 'jam|waktu|kalender',
    'listrik' => 'listrik|cahaya|energi|magnet|rangkaian|lampu',
    'grafik'  => 'grafik|fungsi|kuadrat|data|statistika|diagram|gerak|kecepatan',
    'langit'  => 'planet|bumi|bulan|matahari|bintang|tata surya|gerhana',
    'hidup'   => 'tumbuhan|hewan|daun|fotosintesis|tubuh|ekosistem|sel',
    'bangun'  => 'bangun|luas|keliling|volume|sudut|segitiga|lingkaran|kubus|balok|pythagoras|geometri',
    'hitung'  => 'bilangan|hitung|perkalian|pembagian|penjumlahan|pengurangan|faktor|kelipatan|nilai tempat|fpb|kpk',
];

function h(string $str): string {
    return htmlspecialchars($str, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function kecil(string $str): string {
    return function_exists('mb_strtolower') ? mb_strtolower($str, 'UTF-8') : strtolower($str);
}

function cariMotif(string $judul): string {
    foreach (MOTIF as $nama => $kata) {
        if (preg_match('/\b(?:' . $kata . ')\b/iu', $judul) === 1) {
            return $nama;
        }
    }
    return 'umum';
}

/** Keterangan di <head> aplikasi, dipakai agar pencarian juga menemukan isi (bukan hanya judul). */
function bacaKeterangan(string $path): string {
    $awal = @file_get_contents($path, false, null, 0, 8192);
    if (!is_string($awal)) {
        return '';
    }
    if (preg_match('/<meta\s+name="(?:claude:search|description)"\s+content="([^"]*)"/i', $awal, $m) !== 1) {
        return '';
    }
    return html_entity_decode($m[1], ENT_QUOTES, 'UTF-8');
}

$dir = __DIR__;
$files = @scandir($dir) ?: [];
$apps = [];

foreach ($files as $file) {
    $fullPath = $dir . DIRECTORY_SEPARATOR . $file;
    if (!is_file($fullPath)
        || strtolower(pathinfo($file, PATHINFO_EXTENSION)) !== 'html'
        || strtolower($file) === 'index.html') {
        continue;
    }

    $baseName = pathinfo($file, PATHINFO_FILENAME);
    $title = trim(preg_replace('/\s+/', ' ', str_replace(['-', '_'], ' ', $baseName)) ?? $baseName);

    $level = '';
    if (preg_match('/^(' . implode('|', JENJANG) . ')\s+(.+)$/i', $title, $m) === 1) {
        foreach (JENJANG as $j) {
            if (strcasecmp($j, $m[1]) === 0) {
                $level = $j;
            }
        }
        $title = $m[2];
    }

    $thumbFile = null;
    foreach (['png', 'PNG', 'webp', 'jpg', 'jpeg'] as $ext) {
        if (is_file($dir . DIRECTORY_SEPARATOR . $baseName . '.' . $ext)) {
            $thumbFile = $baseName . '.' . $ext;
            break;
        }
    }

    $apps[] = [
        'file'   => $file,
        'title'  => $title,
        'level'  => $level,
        'thumb'  => $thumbFile,
        'motif'  => cariMotif($title),
        'color'  => (int) (hexdec(substr(md5($baseName), 0, 6)) % JUMLAH_WARNA) + 1,
        'search' => kecil($title . ' ' . $level . ' ' . bacaKeterangan($fullPath)),
    ];
}

usort($apps, static function (array $a, array $b): int {
    return strnatcasecmp($a['title'], $b['title']);
});

/* Buku bersebelahan tidak berwarna sama. */
foreach ($apps as $i => $app) {
    if ($i > 0 && $apps[$i - 1]['color'] === $app['color']) {
        $apps[$i]['color'] = $app['color'] % JUMLAH_WARNA + 1;
    }
}

$totalApps = count($apps);
$levels = array_values(array_filter(JENJANG, static function (string $j) use ($apps): bool {
    return in_array($j, array_column($apps, 'level'), true);
}));
?>
<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Beranda Aplikasi Interaktif</title>
<script>
/* Pasang tema sebelum halaman dilukis agar sinkron dengan seluruh simulasi (stemsim-theme). */
(function () {
  var t = null;
  try { t = localStorage.getItem('stemsim-theme'); } catch (e) {}
  document.documentElement.dataset.theme = (t === 'dark') ? 'dark' : 'light';
})();
</script>
<style>
/* =========================================================
   1. TOKEN (warna dasar sama dengan aplikasi simulasi)
   ========================================================= */
:root {
  --font-ui: ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif;
  --tap: 48px;
  --label: #ffffff;          /* label buku selalu kertas putih, juga di mode gelap */
  --label-ink: #0f172a;
  --label-soft: #475569;
  --label-rule: #bfd3ea;
}
[data-theme="light"] {
  --bg: #eaf2fb;
  --grid: rgba(3, 105, 161, 0.09);
  --panel: #ffffff;
  --line: #c9d9ea;
  --ink: #0f172a;
  --ink-soft: #334155;
  --accent: #0369a1;
  --accent-soft: #dbeefc;
  --on-accent: #ffffff;
  --go: #15803d;
  --on-go: #ffffff;
  --star: #d97706;
  --desk: #e3b778;
  --desk-edge: #c08f4d;
  --page: #ffffff;
  --shadow: rgba(15, 23, 42, 0.18);
  --c1: #1f7ac9; --c1d: #145a99;
  --c2: #15803d; --c2d: #0d5c2b;
  --c3: #c2500d; --c3d: #923a07;
  --c4: #c22468; --c4d: #93174c;
  --c5: #6d46cf; --c5d: #5030a3;
  --c6: #0f7c80; --c6d: #085a5d;
}
[data-theme="dark"] {
  --bg: #070b14;
  --grid: rgba(148, 163, 184, 0.09);
  --panel: #111b2e;
  --line: #2c3c57;
  --ink: #f8fafc;
  --ink-soft: #cbd5e1;
  --accent: #38bdf8;
  --accent-soft: #12344b;
  --on-accent: #04121f;
  --go: #22c55e;
  --on-go: #052e14;
  --star: #fbbf24;
  --desk: #7a5a33;
  --desk-edge: #553c1f;
  --page: #cbd5e1;
  --shadow: rgba(0, 0, 0, 0.55);
  --c1: #2269a8; --c1d: #174b7a;
  --c2: #1b7540; --c2d: #11522b;
  --c3: #b04c14; --c3d: #7f340b;
  --c4: #ab2a62; --c4d: #7b1a45;
  --c5: #6546b8; --c5d: #483089;
  --c6: #17706f; --c6d: #0d4f50;
}

/* =========================================================
   2. DASAR: latar kertas kotak
   ========================================================= */
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  min-height: 100vh;
  font-family: var(--font-ui);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--ink);
  background:
    linear-gradient(to right, var(--grid) 1px, transparent 1px) 0 0 / 28px 28px,
    linear-gradient(to bottom, var(--grid) 1px, transparent 1px) 0 0 / 28px 28px,
    var(--bg);
  -webkit-tap-highlight-color: transparent;
}
.app {
  max-width: 1240px;
  margin: 0 auto;
  padding: max(14px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right))
           max(56px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
}
.ico { width: 24px; height: 24px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }

.btn {
  min-width: var(--tap); min-height: var(--tap);
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 0 16px;
  border: 2px solid var(--line); border-radius: 14px;
  background: var(--panel); color: var(--ink);
  font: 800 17px/1 var(--font-ui);
  cursor: pointer;
  transition: transform .12s ease, border-color .2s ease;
}
.btn:hover { border-color: var(--accent); }
.btn:active { transform: scale(.96); }
.btn[aria-pressed="true"] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
.btn-icon { width: var(--tap); padding: 0; }

/* =========================================================
   3. KEPALA & SAPAAN
   ========================================================= */
.topbar { display: flex; align-items: center; gap: 12px; }
.brand { display: flex; align-items: center; gap: 12px; margin-right: auto; color: inherit; text-decoration: none; border-radius: 12px; }
.brand .logo { width: 44px; height: 44px; border-radius: 13px; display: grid; place-items: center; background: var(--accent); color: var(--on-accent); }
.brand b { display: block; font-size: 20px; font-weight: 800; line-height: 1.15; }
.brand small { display: block; font-size: 14px; color: var(--ink-soft); }

.hello {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 430px);
  align-items: end;
  gap: 24px 40px;
  margin-top: 18px;
  border-bottom: 12px solid var(--desk);
  box-shadow: 0 5px 0 var(--desk-edge);
  border-radius: 0 0 6px 6px;
}
.hello-text { padding: 20px 0 36px; }
.hello h1 { margin: 0 0 10px; font-size: clamp(32px, 5vw, 54px); font-weight: 800; line-height: 1.06; letter-spacing: -0.02em; text-wrap: balance; }
.hello p { margin: 0 0 22px; max-width: 46ch; font-size: 18px; color: var(--ink-soft); }
.hello-art { display: block; width: 100%; height: auto; }

.finder { display: flex; gap: 10px; flex-wrap: wrap; }
.search { position: relative; flex: 1 1 260px; max-width: 440px; }
.search .ico { position: absolute; left: 18px; top: 50%; transform: translateY(-50%); color: var(--accent); pointer-events: none; }
.search input {
  width: 100%; min-height: 60px; padding: 0 18px 0 54px;
  border: 2px solid var(--line); border-radius: 999px;
  background: var(--panel); color: var(--ink);
  font: 700 18px var(--font-ui);
}
.search input::placeholder { color: var(--ink-soft); opacity: 1; }
.search input:focus { border-color: var(--accent); outline: 3px solid var(--accent-soft); outline-offset: 0; }
.btn-go { min-height: 60px; padding: 0 24px; border-radius: 999px; border-color: transparent; background: var(--go); color: var(--on-go); font-size: 18px; }
.btn-go:hover { border-color: transparent; filter: brightness(1.08); }

.wave { transform-origin: 262px 118px; animation: wave 1.1s ease-in-out .5s 4 alternate; }
@keyframes wave { from { transform: rotate(-5deg); } to { transform: rotate(13deg); } }

/* =========================================================
   4. BARIS RAK: jumlah, jenjang, tampilan
   ========================================================= */
.shelf-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; margin: 36px 0 20px; }
.shelf-bar h2 { margin: 0; font-size: 26px; font-weight: 800; line-height: 1.2; }
.count { color: var(--ink-soft); margin-right: auto; }
.group { display: flex; gap: 8px; flex-wrap: wrap; }

.resume {
  display: flex; align-items: center; gap: 14px;
  margin-top: 28px; padding: 12px 18px;
  border: 2px solid var(--line); border-radius: 16px;
  background: var(--panel); color: var(--ink); text-decoration: none;
}
.resume:hover { border-color: var(--accent); }
.resume > .ico:first-child { color: var(--star); }
.resume small { display: block; font-size: 15px; color: var(--ink-soft); }
.resume b { font-weight: 800; }
.resume > .ico:last-child { margin-left: auto; color: var(--accent); }

/* =========================================================
   5. BUKU TULIS
   ========================================================= */
.shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 30px 26px; margin: 0; padding: 0; list-style: none; }
.k1 { --c: var(--c1); --cd: var(--c1d); } .k2 { --c: var(--c2); --cd: var(--c2d); }
.k3 { --c: var(--c3); --cd: var(--c3d); } .k4 { --c: var(--c4); --cd: var(--c4d); }
.k5 { --c: var(--c5); --cd: var(--c5d); } .k6 { --c: var(--c6); --cd: var(--c6d); }

.book { position: relative; display: block; height: 100%; color: var(--label-ink); text-decoration: none; perspective: 1100px; border-radius: 6px 14px 14px 6px; }
.book::before {                                  /* halaman di balik sampul */
  content: ""; position: absolute; inset: 5px -5px -5px 6px; border-radius: 4px 12px 12px 4px;
  background: repeating-linear-gradient(to bottom, transparent 0 21px, var(--label-rule) 21px 22px), var(--page);
  box-shadow: 0 10px 22px -6px var(--shadow);
}
.cover {
  position: relative; height: 100%; min-height: 286px;
  display: flex; flex-direction: column; gap: 14px;
  padding: 16px 14px 14px 30px;
  border-radius: 6px 14px 14px 6px;
  background: linear-gradient(to right, var(--cd) 0 16px, transparent 16px), var(--c);
  transform-origin: left center;
  transition: transform .32s cubic-bezier(.22, 1, .36, 1);
}
.book:hover .cover, .book:focus-visible .cover { transform: rotateY(-17deg); }
.book:active .cover { transform: rotateY(-8deg); }
.pic { flex: 1 1 auto; display: grid; place-items: center; min-height: 128px; color: #ffffff; }
.pic svg { width: 100%; max-width: 172px; height: auto; }
.pic img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 8px; display: block; background: var(--label); }
.label {                                         /* label nama buku tulis */
  min-height: 98px; padding: 10px 12px 8px;
  display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
  border-radius: 6px; background: var(--label);
}
.label h3 { margin: 0; font-size: 18px; font-weight: 800; line-height: 1.22; overflow-wrap: anywhere; }
.meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; padding-top: 6px; border-top: 2px solid var(--label-rule); font-size: 14px; color: var(--label-soft); }
.opened { display: none; align-items: center; gap: 4px; color: #15803d; }
.opened .ico { width: 17px; height: 17px; stroke-width: 3.2; }
.is-opened .opened { display: inline-flex; }

.book.pick { animation: hop .5s ease 3; }
.book.pick .cover { outline: 5px solid var(--star); outline-offset: 3px; }
@keyframes hop { 40% { transform: translateY(-14px) rotate(-1.5deg); } }

/* Tampilan daftar: ringkas, cocok bila aplikasinya banyak */
.shelf.list { grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; }
.list .book { perspective: none; }
.list .book::before { display: none; }
.list .cover { min-height: 72px; flex-direction: row; align-items: stretch; gap: 10px; padding: 8px 8px 8px 22px; border-radius: 6px 12px 12px 6px; background: linear-gradient(to right, var(--cd) 0 12px, transparent 12px), var(--c); }
.list .book:hover .cover, .list .book:focus-visible .cover { transform: translateX(4px); }
.list .pic { flex: 0 0 68px; min-height: 0; }
.list .pic img { height: 100%; aspect-ratio: auto; }
.list .label { flex: 1 1 auto; min-width: 0; min-height: 0; flex-direction: row; align-items: center; }
.list .label h3 { font-size: 17px; }
.list .meta { border: 0; padding: 0; flex: none; }

.empty { padding: 40px 24px; text-align: center; border: 3px dashed var(--line); border-radius: 18px; background: var(--panel); }
.empty h3 { margin: 0 0 6px; font-size: 22px; font-weight: 800; }
.empty p { margin: 0 0 16px; color: var(--ink-soft); }
.empty p:last-child { margin: 0; }

/* =========================================================
   6. RESPONSIF
   ========================================================= */
@media (max-width: 860px) {
  .hello { grid-template-columns: 1fr; gap: 0; }
  .hello-text { padding-bottom: 8px; }
  .hello-art { max-width: 320px; justify-self: center; }
}
@media (max-width: 560px) {
  .app { padding-left: 14px; padding-right: 14px; }
  .brand small { display: none; }
  .finder .btn-go { flex: 1 1 100%; }
  .search { max-width: none; }
  .hello-art { max-width: 250px; }
  .shelf { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 16px; }
  .shelf.list { grid-template-columns: 1fr; }
  .cover { min-height: 232px; padding: 12px 9px 9px 19px; gap: 10px; background: linear-gradient(to right, var(--cd) 0 11px, transparent 11px), var(--c); }
  .pic { min-height: 84px; }
  .label { padding: 8px 9px 6px; }
  .label h3 { font-size: 16px; }
  .shelf:not(.list) .opened span { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
[hidden] { display: none !important; }
</style>
</head>
<body>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <symbol id="i-book" viewBox="0 0 24 24"><path d="M3 5h6a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5H3zM21 5h-6a3 3 0 0 0-3 3v12a2.5 2.5 0 0 1 2.5-2.5H21z"/></symbol>
    <symbol id="i-list" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.900l1.4 1.400M17.7 17.700l1.4 1.400M2 12h2M20 12h2M4.9 19.100l1.4-1.400M17.7 6.300l1.4-1.4"/></symbol>
    <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></symbol>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></symbol>
    <symbol id="i-dice" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></symbol>
    <symbol id="i-mark" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-5-6 5z" fill="currentColor"/></symbol>

    <!-- Gambar sampul: garis putih di atas warna buku -->
    <symbol id="m-rasio" viewBox="4 9 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"><path d="M12 32h16l-2.5 34h-11zM34 32h16l-2.5 34h-11z" fill="currentColor" fill-opacity=".85"/><path d="M66 32h14l-2 34H68zM84 32h14l-2 34H86zM102 32h14l-2 34h-10z" fill="currentColor" fill-opacity=".2"/></g><circle cx="58" cy="43" r="3" fill="currentColor"/><circle cx="58" cy="56" r="3" fill="currentColor"/></symbol>
    <symbol id="m-timbang" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M60 14v54M42 70h36M22 26l76-8"/><path d="M22 26L10 50h24zM98 18L86 42h24z" fill="currentColor" fill-opacity=".2"/><rect x="17" y="39" width="10" height="9" rx="1" fill="currentColor" stroke="none"/><circle cx="98" cy="35" r="4.5" fill="currentColor" stroke="none"/></g></symbol>
    <symbol id="m-simetri" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M52 40C44 8 14 8 16 28c1 10 12 14 20 13-12 2-16 12-10 20 8 9 24-2 26-21z" fill="currentColor" fill-opacity=".85"/><path d="M68 40c8-32 38-32 36-12-1 10-12 14-20 13 12 2 16 12 10 20-8 9-24-2-26-21z" fill="currentColor" fill-opacity=".2"/><path d="M60 6v68" stroke-dasharray="6 7"/></g></symbol>
    <symbol id="m-pecahan" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"><circle cx="54" cy="42" r="30" fill="currentColor" fill-opacity=".2"/><path d="M54 42V12M54 42h30M54 42v30M54 42H24"/><path d="M62 34V6a28 28 0 0 1 28 28z" fill="currentColor"/></g></symbol>
    <symbol id="m-air" viewBox="-5 -7 130 87"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M38 44h46a14 14 0 0 0 2-28A21 21 0 0 0 46 14a15.5 15.5 0 0 0-8 30z" fill="currentColor" fill-opacity=".85"/><path d="M46 53l-3 8M61 53l-3 8M76 53l-3 8"/><path d="M14 72c8 0 8-5 15-5s8 5 15 5 8-5 15-5 8 5 15 5 8-5 15-5 8 5 15 5"/></g></symbol>
    <symbol id="m-jam" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="42" r="29" fill="currentColor" fill-opacity=".2"/><path d="M60 42V23M60 42l13 9M60 18v0M84 42h0M60 66v0M36 42h0"/><path d="M36 12l-9 9M84 12l9 9"/></g></symbol>
    <symbol id="m-listrik" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M50 56c0-8-10-11-10-24a20 20 0 0 1 40 0c0 13-10 16-10 24z" fill="currentColor" fill-opacity=".85"/><path d="M50 64h20M54 72h12M24 32h-8M104 32h-8M33 10l-6-5M87 10l6-5"/></g></symbol>
    <symbol id="m-grafik" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8v62h80"/><path d="M34 16c10 56 44 56 56 0"/></g><circle cx="62" cy="58" r="5.5" fill="currentColor"/><circle cx="39" cy="34" r="5.5" fill="currentColor"/><circle cx="85" cy="34" r="5.5" fill="currentColor"/></symbol>
    <symbol id="m-langit" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="42" r="20" fill="currentColor" fill-opacity=".85"/><path d="M42 50C22 60 14 66 18 70c6 6 34-6 56-20s34-28 30-33c-3-4-14 0-28 8"/><path d="M22 16v8M18 20h8M100 58v8M96 62h8"/></g></symbol>
    <symbol id="m-hidup" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M60 72V40"/><path d="M60 48C32 50 24 34 24 18c22-2 36 8 36 30z" fill="currentColor" fill-opacity=".85"/><path d="M60 40c0-20 14-30 34-29 0 18-10 30-34 29z" fill="currentColor" fill-opacity=".2"/><path d="M40 72h40"/></g></symbol>
    <symbol id="m-bangun" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"><path d="M10 68l24-46 24 46z" fill="currentColor" fill-opacity=".85"/><rect x="66" y="34" width="34" height="34" fill="currentColor" fill-opacity=".2"/><circle cx="72" cy="22" r="14" fill="currentColor" fill-opacity=".2"/></g></symbol>
    <symbol id="m-hitung" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M38 10v20M28 20h20M74 20h20M31 51l14 14M45 51L31 65M74 58h20"/></g><circle cx="84" cy="48" r="4" fill="currentColor"/><circle cx="84" cy="68" r="4" fill="currentColor"/></symbol>
    <symbol id="m-umum" viewBox="0 0 120 80"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 68h88V54H16zM28 54v6M40 54v6M52 54v6M64 54v6M76 54v6M88 54v6" fill="currentColor" fill-opacity=".2"/><path d="M26 42l6-15 46-21 7 15-46 21z" fill="currentColor" fill-opacity=".85"/></g></symbol>
  </defs>
</svg>

<div class="app">

  <header class="topbar">
    <a class="brand" href="./">
      <span class="logo" aria-hidden="true"><svg class="ico"><use href="#i-book"/></svg></span>
      <span><b>Simulasi Interaktif</b><small>Koleksi Media Belajar</small></span>
    </a>
    <button type="button" class="btn btn-icon" id="btnTheme" aria-label="Mode gelap" title="Mode gelap"><svg class="ico"><use href="#i-moon"/></svg></button>
  </header>

  <main>
    <section class="hello">
      <div class="hello-text">
        <h1>Mau belajar apa hari ini?</h1>
        <p>Pilih satu buku, lalu coba sendiri. Boleh salah, boleh diulang.</p>
        <?php if ($totalApps > 0): ?>
        <div class="finder">
          <label class="search">
            <span class="sr">Cari pelajaran</span>
            <svg class="ico" aria-hidden="true"><use href="#i-search"/></svg>
            <input type="search" id="searchInput" placeholder="Cari pelajaran" autocomplete="off">
          </label>
          <button type="button" class="btn btn-go" id="btnRandom"><svg class="ico"><use href="#i-dice"/></svg>Pilihkan untukku</button>
        </div>
        <?php endif; ?>
      </div>

      <!-- Murid melambai di balik meja -->
      <svg class="hello-art" viewBox="0 0 400 260" aria-hidden="true">
        <g>
          <path d="M128 260v-46c0-34 24-52 62-52s62 18 62 52v46z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
          <path d="M172 160l18 24 18-24 8 6-20 32h-12l-20-32z" fill="#dc2626"/>
          <path d="M184 190h12l6 44-12 12-12-12z" fill="#dc2626"/>
          <rect x="176" y="138" width="28" height="30" rx="12" fill="#cf9464"/>
          <circle cx="190" cy="100" r="46" fill="#e0a878"/>
          <circle cx="144" cy="104" r="9" fill="#e0a878"/><circle cx="236" cy="104" r="9" fill="#e0a878"/>
          <path d="M142 98c-4-40 20-60 50-60s52 20 46 60c-8-8-12-18-14-26-20 12-52 12-68 4-2 10-6 16-14 22z" fill="#3b2a20"/>
          <circle cx="173" cy="106" r="5" fill="#3b2a20"/><circle cx="207" cy="106" r="5" fill="#3b2a20"/>
          <path d="M174 122c8 11 24 11 32 0z" fill="#8f2f2f"/>
        </g>
        <g class="wave">
          <path d="M238 196c22-8 36-30 42-66" fill="none" stroke="#ffffff" stroke-width="30" stroke-linecap="round"/>
          <path d="M279 134l5-26" fill="none" stroke="#e0a878" stroke-width="19" stroke-linecap="round"/>
          <path d="M276 104l-9-20M284 100l-2-24M292 102l6-23M296 110l14-15" fill="none" stroke="#e0a878" stroke-width="8.5" stroke-linecap="round"/>
          <circle cx="285" cy="106" r="14" fill="#e0a878"/>
        </g>
        <g>
          <rect x="22" y="234" width="136" height="26" rx="5" fill="var(--c1)"/><rect x="34" y="239" width="124" height="16" fill="#ffffff"/>
          <rect x="34" y="210" width="118" height="24" rx="5" fill="var(--c3)"/><rect x="34" y="215" width="108" height="14" fill="#ffffff"/>
          <rect x="18" y="186" width="128" height="24" rx="5" fill="var(--c2)"/><rect x="30" y="191" width="116" height="14" fill="#ffffff"/>
          <circle cx="82" cy="165" r="20" fill="#dc2626"/><path d="M82 148c0-8 4-12 10-14" fill="none" stroke="#7c4a21" stroke-width="4" stroke-linecap="round"/><path d="M86 142c6-8 16-6 18-4-4 6-12 8-18 4z" fill="#22a34a"/>
        </g>
        <g>
          <path d="M322 206l-8-70 6-12 8 11 4 71z" fill="#fbbf24"/><path d="M314 136l6-12 8 11z" fill="#f4dcb8"/>
          <path d="M342 206v-86h14v86z" fill="var(--c4)"/><path d="M342 120l7-15 7 15z" fill="#f4dcb8"/>
          <path d="M366 206l12-62 12 3-10 59z" fill="var(--c5)"/>
          <path d="M306 196h88l-8 64h-72z" fill="var(--c6)"/><path d="M309 218h82l-1.5 12h-79z" fill="#ffffff" fill-opacity=".35"/>
        </g>
      </svg>
    </section>

    <?php if ($totalApps === 0): ?>
      <div class="empty" style="margin-top:36px">
        <h3>Rak bukunya masih kosong</h3>
        <p>Letakkan file <code>.html</code> di folder yang sama dengan <code>index.php</code>. Bukunya akan muncul di sini.</p>
      </div>
    <?php else: ?>

    <a class="resume" id="resume" href="#" hidden>
      <svg class="ico" aria-hidden="true"><use href="#i-mark"/></svg>
      <span><small>Terakhir dibuka</small><b id="resumeTitle"></b></span>
      <svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg>
    </a>

    <div class="shelf-bar">
      <h2>Rak buku</h2>
      <span class="count" id="count" role="status"><?= $totalApps ?> buku</span>
      <?php if (count($levels) > 1): ?>
      <div class="group" id="levels" role="group" aria-label="Pilih jenjang">
        <button type="button" class="btn" data-level="" aria-pressed="true">Semua</button>
        <?php foreach ($levels as $lv): ?>
        <button type="button" class="btn" data-level="<?= h($lv) ?>" aria-pressed="false"><?= h($lv) ?></button>
        <?php endforeach; ?>
      </div>
      <?php endif; ?>
      <button type="button" class="btn" id="btnView" aria-pressed="false"><svg class="ico"><use href="#i-list"/></svg>Daftar</button>
    </div>

    <ul class="shelf" id="shelf">
      <?php foreach ($apps as $app): ?>
      <li data-search="<?= h($app['search']) ?>" data-level="<?= h($app['level']) ?>">
        <a class="book k<?= $app['color'] ?>" href="<?= h(rawurlencode($app['file'])) ?>" data-file="<?= h($app['file']) ?>">
          <div class="cover">
            <div class="pic">
              <?php if ($app['thumb'] !== null): ?>
              <img src="<?= h(rawurlencode($app['thumb'])) ?>" alt="" loading="lazy">
              <?php else: ?>
              <svg viewBox="0 0 120 80" aria-hidden="true"><use href="#m-<?= h($app['motif']) ?>"/></svg>
              <?php endif; ?>
            </div>
            <div class="label">
              <h3><?= h($app['title']) ?></h3>
              <div class="meta">
                <span><?= $app['level'] !== '' ? h($app['level']) : 'Simulasi' ?></span>
                <span class="opened"><svg class="ico" aria-hidden="true"><use href="#i-check"/></svg><span>Pernah dibuka</span></span>
              </div>
            </div>
          </div>
        </a>
      </li>
      <?php endforeach; ?>
    </ul>

    <div class="empty" id="noResult" hidden>
      <h3>Bukunya belum ketemu</h3>
      <p>Coba kata lain yang lebih pendek, misalnya "air" atau "pecahan".</p>
      <button type="button" class="btn" id="btnClear">Tampilkan semua buku</button>
    </div>
    <?php endif; ?>
  </main>
</div>

<script>
'use strict';
(function () {
  function $(id) { return document.getElementById(id); }
  var store = {
    get: function (k) { try { return localStorage.getItem('stemsim-' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('stemsim-' + k, v); } catch (e) {} }
  };

  /* ---------- Tema, sinkron dengan aplikasi simulasi ---------- */
  var btnTheme = $('btnTheme');
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    var label = t === 'dark' ? 'Mode terang' : 'Mode gelap';
    btnTheme.querySelector('use').setAttribute('href', t === 'dark' ? '#i-sun' : '#i-moon');
    btnTheme.setAttribute('aria-label', label); btnTheme.title = label;
  }
  applyTheme(document.documentElement.dataset.theme);
  btnTheme.addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('theme', t); applyTheme(t);
  });

  var shelf = $('shelf');
  if (!shelf) return;
  var items = Array.prototype.slice.call(shelf.children);
  var books = items.map(function (li) { return li.querySelector('.book'); });
  var search = $('searchInput'), level = '';

  /* ---------- Cari & jenjang ---------- */
  function filter() {
    var words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (li) {
      var ok = (!level || li.dataset.level === level) && words.every(function (w) { return li.dataset.search.indexOf(w) !== -1; });
      li.hidden = !ok; if (ok) n++;
    });
    $('count').textContent = n + ' buku';
    $('noResult').hidden = n > 0;
    $('btnRandom').disabled = n === 0;
  }
  function setLevel(v) {
    level = v;
    document.querySelectorAll('#levels button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.level === v)); });
    filter();
  }
  search.addEventListener('input', filter);
  document.querySelectorAll('#levels button').forEach(function (b) { b.addEventListener('click', function () { setLevel(b.dataset.level); }); });
  $('btnClear').addEventListener('click', function () { search.value = ''; setLevel(''); search.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== search && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); search.focus(); }
    else if (e.key === 'Escape' && document.activeElement === search) { search.value = ''; filter(); }
  });

  /* ---------- Tampilan rak / daftar ---------- */
  function setView(list) {
    shelf.classList.toggle('list', list);
    $('btnView').setAttribute('aria-pressed', String(list));
  }
  setView(store.get('view') === 'list');
  $('btnView').addEventListener('click', function () {
    var list = !shelf.classList.contains('list'); store.set('view', list ? 'list' : 'rak'); setView(list);
  });

  /* ---------- Pilihkan untukku: utamakan yang belum pernah dibuka ---------- */
  var last = null;
  $('btnRandom').addEventListener('click', function () {
    var all = books.filter(function (b, i) { return !items[i].hidden; });
    var fresh = all.filter(function (b) { return !b.classList.contains('is-opened'); });
    var pool = fresh.length ? fresh : all;
    if (pool.length > 1) pool = pool.filter(function (b) { return b !== last; });
    if (!pool.length) return;
    if (last) last.classList.remove('pick');
    last = pool[Math.floor(Math.random() * pool.length)];
    void last.offsetWidth; last.classList.add('pick');
    last.focus({ preventScroll: true });
    last.scrollIntoView({ block: 'center' });
  });

  /* ---------- Ingat buku yang pernah dibuka (hanya di perangkat ini) ---------- */
  function openedList() {
    try { var a = JSON.parse(store.get('opened') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function showOpened() {
    var list = openedList(), recent = null;
    books.forEach(function (b) {
      b.classList.toggle('is-opened', list.indexOf(b.dataset.file) !== -1);
      if (b.dataset.file === list[0]) recent = b;
    });
    $('resume').hidden = !recent;
    if (recent) { $('resume').href = recent.getAttribute('href'); $('resumeTitle').textContent = recent.querySelector('h3').textContent; }
  }
  function remember(b) {
    var f = b.dataset.file;
    store.set('opened', JSON.stringify([f].concat(openedList().filter(function (x) { return x !== f; }))));
  }
  books.forEach(function (b) {
    b.addEventListener('click', function () { remember(b); });
    b.addEventListener('auxclick', function (e) { if (e.button === 1) remember(b); });
  });
  /* Saat kembali dari aplikasi: segarkan tanda & tema */
  window.addEventListener('pageshow', function () {
    applyTheme(store.get('theme') === 'dark' ? 'dark' : 'light'); showOpened(); filter();
  });
})();
</script>
</body>
</html>
