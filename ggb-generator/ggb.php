<?php
/**
 * ggb.php — Generator applet GeoGebra lewat parameter URL.
 *
 * Contoh:
 *   ggb.php?cmd=f(x)=x^2-2;A=(1,-1);g:y=2x-3
 *   ggb.php?app=3d&cmd=s:x^2+y^2+z^2=9
 *   ggb.php?cmd=f(x)=sin(x)&xmin=-7&xmax=7&ymin=-2&ymax=2&grid=1&algebra=0
 *   ggb.php?id=RHYH3UQ8              (buka materi dari geogebra.org)
 *
 * Tanpa parameter -> tampil halaman pembuat (builder) + dokumentasi.
 */

declare(strict_types=1);

// ---------- helper ----------
function p(string $key, $default = null) {
    return isset($_GET[$key]) && $_GET[$key] !== '' ? $_GET[$key] : $default;
}
function pbool(string $key, ?bool $default = null): ?bool {
    $v = p($key);
    if ($v === null) return $default;
    return !in_array(strtolower((string)$v), ['0', 'false', 'no', 'off', 'tidak'], true);
}
function pnum(string $key): ?float {
    $v = p($key);
    return ($v !== null && is_numeric($v)) ? (float)$v : null;
}
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
function js($v): string {
    return json_encode($v, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE);
}

/** Pisah perintah pada ';' atau baris baru, kecuali di dalam "teks" atau kurung. */
function splitCommands(string $src): array {
    $out = []; $buf = ''; $depth = 0; $inStr = false;
    $len = strlen($src);
    for ($i = 0; $i < $len; $i++) {
        $ch = $src[$i];
        if ($ch === '"') { $inStr = !$inStr; }
        elseif (!$inStr && strpos('([{', $ch) !== false) { $depth++; }
        elseif (!$inStr && strpos(')]}', $ch) !== false) { $depth = max(0, $depth - 1); }
        if (!$inStr && $depth === 0 && ($ch === ';' || $ch === "\n")) {
            if (trim($buf) !== '') $out[] = trim($buf);
            $buf = '';
            continue;
        }
        $buf .= $ch;
    }
    if (trim($buf) !== '') $out[] = trim($buf);
    return $out;
}

// ---------- kumpulkan perintah ----------
// Baca query string mentah agar tanda '+' tetap '+' (bukan spasi), mis. cmd=f(x)=x+1
$raw = ['cmd' => [], 'c' => [], 'f' => []];
foreach (explode('&', (string)($_SERVER['QUERY_STRING'] ?? '')) as $pair) {
    if ($pair === '') continue;
    [$k, $v] = array_pad(explode('=', $pair, 2), 2, '');
    $k = preg_replace('/\[\]$/', '', rawurldecode($k));
    if (isset($raw[$k])) $raw[$k][] = rawurldecode($v);
}
$commands = [];
foreach (['cmd', 'c', 'f'] as $k) {
    foreach ($raw[$k] as $v) {
        if (!is_string($v)) continue;
        $commands = array_merge($commands, $k === 'c' ? [trim($v)] : splitCommands($v));
    }
}
$commands = array_values(array_filter($commands, fn($c) => $c !== ''));

// Perintah tambahan dari parameter praktis
$after = [];
$xmin = pnum('xmin'); $xmax = pnum('xmax'); $ymin = pnum('ymin'); $ymax = pnum('ymax');
$zmin = pnum('zmin'); $zmax = pnum('zmax');
$axes = pbool('axes');
$grid = pbool('grid');
if (($fix = p('color')) && is_string($fix)) {
    // color=f:red,A:#0055ff
    foreach (explode(',', $fix) as $pair) {
        [$obj, $col] = array_pad(explode(':', $pair, 2), 2, '');
        if (preg_match('/^[\p{L}\w\'_{}]+$/u', $obj) && $col !== '') {
            $after[] = 'SetColor(' . $obj . ',"' . str_replace('"', '', $col) . '")';
        }
    }
}
if (pbool('fixall', false)) $after[] = '__FIXALL__';

// ---------- opsi applet ----------
$appMap = ['graphing' => 'graphing', 'grafik' => 'graphing', 'geometry' => 'geometry', 'geometri' => 'geometry',
           '3d' => '3d', 'cas' => 'cas', 'classic' => 'classic', 'suite' => 'suite', 'notes' => 'notes',
           'scientific' => 'scientific'];
$app = $appMap[strtolower((string)p('app', 'graphing'))] ?? 'graphing';

$width  = p('width');
$height = p('height');
$full   = !($width && $height && is_numeric($width) && is_numeric($height));

$params = [
    'appName'               => $app,
    'showToolBar'           => pbool('toolbar', false),
    'showAlgebraInput'      => pbool('input', pbool('algebra', true)),
    'showMenuBar'           => pbool('menu', false),
    'showResetIcon'         => pbool('reset', true),
    'enableShiftDragZoom'   => pbool('zoom', true),
    'enableRightClick'      => pbool('rightclick', true),
    'enableLabelDrags'      => pbool('labeldrag', true),
    'showZoomButtons'       => pbool('zoombuttons', true),
    'showFullscreenButton'  => pbool('fullscreen', true),
    'capturingThreshold'    => null,
    'showKeyboardOnFocus'   => pbool('keyboard', true) ? 'auto' : 'false',
    'language'              => (string)p('lang', 'id'),
    'autoHeight'            => false,
    'useBrowserForJS'       => true,
];
if (!pbool('algebra', true)) {
    // Aplikasi graphing/geometry/3d selalu punya sidebar (Aljabar/Alat/Tabel).
    // Untuk menyembunyikannya, pakai mesin "classic" dengan tampilan grafik saja.
    if (in_array($app, ['graphing', 'geometry', '3d'], true)) {
        $params['appName'] = 'classic';
        $params['showStyleBar'] = false;
    }
    if (!p('perspective')) $params['perspective'] = $app === '3d' ? 'T' : 'G';
}
if ($pp = p('perspective')) $params['perspective'] = (string)$pp;
if ($id = p('id')) $params['material_id'] = preg_replace('/[^A-Za-z0-9]/', '', (string)$id);
if ($b64 = p('ggbBase64')) $params['ggbBase64'] = preg_replace('/[^A-Za-z0-9+\/=]/', '', (string)$b64);
if (!$full) { $params['width'] = (int)$width; $params['height'] = (int)$height; }
$params = array_filter($params, fn($v) => $v !== null);

$title  = (string)p('title', 'GeoGebra');
$bare   = pbool('bare', false);
$hasAny = $commands || isset($params['material_id']) || isset($params['ggbBase64']) || p('app');

// ---------- halaman builder (tanpa parameter) ----------
if (!$hasAny):
    $self = h(strtok($_SERVER['REQUEST_URI'] ?? 'ggb.php', '?'));
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Generator GeoGebra via URL</title>
<style>
  :root { --bg:#f6f7fb; --card:#fff; --ink:#1d2433; --mute:#5b6476; --acc:#6557d2; --line:#dfe2ea; }
  * { box-sizing:border-box; }
  body { margin:0; font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }
  main { max-width:980px; margin:0 auto; padding:32px 20px 60px; }
  h1 { margin:0 0 4px; font-size:28px; } h2 { margin-top:36px; font-size:20px; }
  p.lead { color:var(--mute); margin-top:0; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:20px; }
  label { display:block; font-weight:600; font-size:14px; margin:12px 0 4px; }
  textarea, input, select { width:100%; padding:9px 11px; border:1px solid var(--line); border-radius:8px; font:inherit; }
  textarea { font-family:ui-monospace,Consolas,monospace; min-height:120px; }
  .row { display:grid; grid-template-columns:repeat(auto-fit,minmax(120px,1fr)); gap:10px; }
  .checks { display:flex; flex-wrap:wrap; gap:16px; margin-top:12px; }
  .checks label { display:flex; gap:6px; align-items:center; font-weight:500; margin:0; }
  .checks input { width:auto; }
  .out { margin-top:16px; display:flex; gap:8px; }
  .out input { font-family:ui-monospace,monospace; font-size:13px; }
  button, .btn { background:var(--acc); color:#fff; border:0; border-radius:8px; padding:9px 16px; font:inherit; font-weight:600; cursor:pointer; text-decoration:none; white-space:nowrap; }
  table { width:100%; border-collapse:collapse; font-size:14px; background:var(--card); }
  th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); vertical-align:top; }
  code { font-family:ui-monospace,Consolas,monospace; background:#eef0f6; padding:1px 5px; border-radius:4px; font-size:13px; }
  ul.ex { padding-left:18px; } ul.ex a { color:var(--acc); word-break:break-all; }
</style>
</head>
<body>
<main>
  <h1>Generator GeoGebra via URL</h1>
  <p class="lead">Tulis <code>ggb.php?</code> diikuti parameter, misalnya <code>ggb.php?cmd=f(x)=x^2;A=(1,1)</code>. Atau susun di bawah ini.</p>

  <div class="card">
    <label for="cmd">Perintah GeoGebra (pisahkan dengan <code>;</code> atau baris baru)</label>
    <textarea id="cmd">f(x)=x^2-2x-3
A=(1,-4)
g:y=2x-5</textarea>
    <div class="row">
      <div><label for="app">Aplikasi</label>
        <select id="app"><option>graphing</option><option>geometry</option><option>3d</option><option>cas</option><option>classic</option><option>suite</option></select></div>
      <div><label for="xmin">xmin</label><input id="xmin" type="number" step="any"></div>
      <div><label for="xmax">xmax</label><input id="xmax" type="number" step="any"></div>
      <div><label for="ymin">ymin</label><input id="ymin" type="number" step="any"></div>
      <div><label for="ymax">ymax</label><input id="ymax" type="number" step="any"></div>
    </div>
    <div class="row">
      <div><label for="color">Warna (obj:warna, ...)</label><input id="color" placeholder="f:red,A:#0055ff"></div>
      <div><label for="title">Judul</label><input id="title" placeholder="Parabola"></div>
    </div>
    <div class="checks">
      <label><input type="checkbox" id="algebra" checked> Panel aljabar</label>
      <label><input type="checkbox" id="keyboard" checked> Keyboard virtual</label>
      <label><input type="checkbox" id="toolbar"> Toolbar</label>
      <label><input type="checkbox" id="menu"> Menu</label>
      <label><input type="checkbox" id="grid"> Grid</label>
      <label><input type="checkbox" id="axes" checked> Sumbu</label>
      <label><input type="checkbox" id="fixall"> Kunci objek</label>
      <label><input type="checkbox" id="bare"> Tanpa bilah atas</label>
    </div>
    <div class="out">
      <input id="url" readonly aria-label="URL hasil">
      <button type="button" id="copy">Salin</button>
      <a class="btn" id="open" target="_blank" rel="noopener">Buka</a>
    </div>
  </div>

  <h2>Parameter</h2>
  <table>
    <tr><th>Parameter</th><th>Keterangan</th><th>Contoh</th></tr>
    <tr><td><code>cmd</code></td><td>Perintah GeoGebra, dipisah <code>;</code> atau baris baru (<code>%0A</code>). Alias: <code>f</code>. Bisa juga <code>c[]=...&amp;c[]=...</code></td><td><code>cmd=f(x)=x^2;A=(1,1)</code></td></tr>
    <tr><td><code>app</code></td><td><code>graphing</code> (bawaan), <code>geometry</code>, <code>3d</code>, <code>cas</code>, <code>classic</code>, <code>suite</code></td><td><code>app=3d</code></td></tr>
    <tr><td><code>xmin xmax ymin ymax</code> (<code>zmin zmax</code>)</td><td>Jendela tampilan</td><td><code>xmin=-5&amp;xmax=5</code></td></tr>
    <tr><td><code>axes</code>, <code>grid</code></td><td>Tampilkan sumbu / grid (1/0)</td><td><code>grid=1</code></td></tr>
    <tr><td><code>algebra</code>, <code>toolbar</code>, <code>menu</code>, <code>input</code></td><td>Tampilkan panel aljabar, toolbar, menu, input bar (1/0)</td><td><code>algebra=0</code></td></tr>
    <tr><td><code>keyboard</code></td><td>Keyboard virtual GeoGebra muncul saat mengetik (1/0)</td><td><code>keyboard=0</code></td></tr>
    <tr><td><code>color</code></td><td>Warna objek: <code>nama:warna</code> dipisah koma</td><td><code>color=f:red,A:%230055ff</code></td></tr>
    <tr><td><code>fixall</code></td><td>Kunci semua objek agar tidak bisa digeser</td><td><code>fixall=1</code></td></tr>
    <tr><td><code>id</code></td><td>Buka materi geogebra.org berdasarkan ID</td><td><code>id=RHYH3UQ8</code></td></tr>
    <tr><td><code>ggbBase64</code></td><td>Muat file .ggb dalam bentuk base64</td><td></td></tr>
    <tr><td><code>width</code>, <code>height</code></td><td>Ukuran tetap (px). Tanpa ini applet memenuhi layar</td><td><code>width=800&amp;height=500</code></td></tr>
    <tr><td><code>perspective</code></td><td>Tata letak tampilan GeoGebra (A=aljabar, G=grafik, T=3D, C=CAS)</td><td><code>perspective=AG</code></td></tr>
    <tr><td><code>lang</code></td><td>Bahasa antarmuka (bawaan <code>id</code>)</td><td><code>lang=en</code></td></tr>
    <tr><td><code>title</code>, <code>bare</code></td><td>Judul halaman; <code>bare=1</code> sembunyikan bilah atas (cocok untuk iframe)</td><td><code>bare=1</code></td></tr>
    <tr><td><code>zoom</code>, <code>rightclick</code>, <code>reset</code>, <code>fullscreen</code>, <code>zoombuttons</code></td><td>Izinkan geser/zoom, klik kanan, tombol reset, tombol layar penuh, tombol zoom (1/0)</td><td><code>zoom=0</code></td></tr>
  </table>

  <h2>Contoh</h2>
  <ul class="ex" id="examples"></ul>
</main>
<script>
(function () {
  const base = <?= js($self) ?>;
  const examples = [
    'cmd=f(x)=x^2-2x-3;A=(1,-4);g:y=2x-5&color=f:blue,A:red',
    'cmd=f(x)=sin(x);g(x)=cos(x)&xmin=-7&xmax=7&ymin=-2&ymax=2&grid=1',
    'cmd=a=Slider(-5,5,0.1);b=Slider(-5,5,0.1);f(x)=a x+b',
    'cmd=A=(0,0);B=(4,0);C=(1,3);t=Polygon(A,B,C);Circle(A,B,C)&app=geometry',
    'app=3d&cmd=s:x^2+y^2+z^2=9;P=(3,0,0)',
    'cmd=Integral(x^2,0,2)&xmin=-1&xmax=3&ymin=-1&ymax=5&algebra=0',
  ];
  const ul = document.getElementById('examples');
  examples.forEach(q => {
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = base + '?' + q.split('&').map(kv => { const i = kv.indexOf('='); return kv.slice(0, i) + '=' + encodeURIComponent(kv.slice(i + 1)); }).join('&');
    a.textContent = 'ggb.php?' + q; a.target = '_blank';
    li.appendChild(a); ul.appendChild(li);
  });

  const $ = id => document.getElementById(id);
  function build() {
    const q = new URLSearchParams();
    const cmds = $('cmd').value.split('\n').map(s => s.trim()).filter(Boolean).join(';');
    if (cmds) q.set('cmd', cmds);
    if ($('app').value !== 'graphing') q.set('app', $('app').value);
    ['xmin','xmax','ymin','ymax','color','title'].forEach(k => { if ($(k).value.trim()) q.set(k, $(k).value.trim()); });
    if (!$('algebra').checked) q.set('algebra', '0');
    if (!$('axes').checked) q.set('axes', '0');
    if (!$('keyboard').checked) q.set('keyboard', '0');
    ['toolbar','menu','grid','fixall','bare'].forEach(k => { if ($(k).checked) q.set(k, '1'); });
    const url = new URL(base, location.href).href + '?' + q.toString();
    $('url').value = url; $('open').href = url;
  }
  document.querySelectorAll('input,textarea,select').forEach(el => el.addEventListener('input', build));
  $('copy').onclick = () => { navigator.clipboard.writeText($('url').value); $('copy').textContent = 'Tersalin'; setTimeout(() => $('copy').textContent = 'Salin', 1200); };
  build();
})();
</script>
</body>
</html>
<?php
    exit;
endif;

// ---------- halaman applet ----------
$view = [
    'xmin' => $xmin, 'xmax' => $xmax, 'ymin' => $ymin, 'ymax' => $ymax,
    'zmin' => $zmin, 'zmax' => $zmax, 'axes' => $axes, 'grid' => $grid,
];
?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h($title) ?></title>
<script src="https://www.geogebra.org/apps/deployggb.js"></script>
<style>
  html, body { margin:0; height:100%; font:14px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:#fff; }
  body { display:flex; flex-direction:column; }
  header { display:flex; align-items:center; gap:8px; padding:6px 12px; border-bottom:1px solid #e3e5ec; background:#f8f9fc; }
  header h1 { font-size:15px; margin:0; flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  header button { border:1px solid #cfd3de; background:#fff; border-radius:6px; padding:5px 10px; font:inherit; cursor:pointer; }
  header button:hover { background:#eef0f6; }
  .ggb-wrap { flex:1; min-height:0; position:relative; <?= $full ? '' : 'display:flex; justify-content:center; padding:12px;' ?> }
  #ggb { <?= $full ? 'position:absolute; inset:0;' : '' ?> }
  #err { display:none; padding:10px 14px; background:#fff3f3; color:#9a1c1c; border-bottom:1px solid #f3caca; font-size:13px; }
</style>
</head>
<body>
<?php if (!$bare): ?>
<header>
  <h1><?= h($title) ?></h1>
  <button type="button" id="btnPng">Unduh PNG</button>
  <button type="button" id="btnGgb">Unduh .ggb</button>
  <button type="button" id="btnLink">Salin link</button>
</header>
<?php endif; ?>
<div id="err" role="alert"></div>
<div class="ggb-wrap"><div id="ggb"></div></div>
<script>
(function () {
  const commands = <?= js($commands) ?>;
  const after    = <?= js($after) ?>;
  const view     = <?= js($view) ?>;
  const params   = <?= js($params) ?>;
  const full     = <?= js($full) ?>;
  const forcePerspective = <?= js($params['perspective'] ?? null) ?>;
  const errors   = [];

  function showErrors() {
    if (!errors.length) return;
    const el = document.getElementById('err');
    el.textContent = 'Perintah gagal: ' + errors.join(' | ');
    el.style.display = 'block';
  }

  params.appletOnLoad = function (api) {
    window.ggbApi = api;
    api.setRepaintingActive(false);
    commands.forEach(c => { try { if (!api.evalCommand(c)) errors.push(c); } catch (e) { errors.push(c); } });
    after.forEach(c => {
      if (c === '__FIXALL__') { api.getAllObjectNames().forEach(n => api.setFixed(n, true, true)); return; }
      try { api.evalCommand(c); } catch (e) {}
    });
    if (view.axes !== null) api.setAxesVisible(view.axes, view.axes);
    if (view.grid !== null) api.setGridVisible(view.grid);
    if (view.xmin !== null || view.xmax !== null || view.ymin !== null || view.ymax !== null) {
      const xmin = view.xmin ?? -10, xmax = view.xmax ?? 10, ymin = view.ymin ?? -10, ymax = view.ymax ?? 10;
      if (<?= js($app) ?> === '3d') {
        api.setCoordSystem(xmin, xmax, ymin, ymax, view.zmin ?? -10, view.zmax ?? 10, false);
      } else {
        api.setCoordSystem(xmin, xmax, ymin, ymax);
      }
    }
    if (forcePerspective) { try { api.setPerspective(forcePerspective); } catch (e) {} }
    api.setRepaintingActive(true);
    showErrors();
  };

  if (full) {
    const wrap = document.querySelector('.ggb-wrap');
    params.width = wrap.clientWidth; params.height = wrap.clientHeight;
  }
  const applet = new GGBApplet(params, true);
  window.addEventListener('load', () => applet.inject('ggb'));

  if (full) {
    let t;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const wrap = document.querySelector('.ggb-wrap');
        if (window.ggbApi) window.ggbApi.setSize(wrap.clientWidth, wrap.clientHeight);
      }, 150);
    });
  }

  function download(name, href) { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); }
  const fname = <?= js(preg_replace('/[^\w\-]+/u', '_', $title) ?: 'geogebra') ?>;
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('btnPng',  () => window.ggbApi && download(fname + '.png', 'data:image/png;base64,' + window.ggbApi.getPNGBase64(2, true, 144)));
  on('btnGgb',  () => window.ggbApi && window.ggbApi.getBase64(b => download(fname + '.ggb', 'data:application/vnd.geogebra.file;base64,' + b)));
  on('btnLink', function () {
    navigator.clipboard.writeText(location.href);
    this.textContent = 'Tersalin'; setTimeout(() => this.textContent = 'Salin link', 1200);
  });
})();
</script>
</body>
</html>
