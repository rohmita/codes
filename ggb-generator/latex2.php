<?php
/**
 * latex2.php — Teks + rumus LaTeX dengan penanda $ menjadi gambar.
 *
 * Mendukung:
 *   $...$  dan \(...\)        rumus sebaris
 *   $$...$$ dan \[...\]       rumus terpisah (di tengah, baris sendiri)
 *   \begin{equation|align|gather|multline}...\end{...}   rumus terpisah
 *   Kode tanpa penanda $ (seperti latex.php)  -> seluruh masukan dianggap rumus
 *
 * Contoh:
 *   latex2.php?tex=Akar dari $x^2-5x+6=0$ adalah $x=2$ dan $x=3$.
 *   latex2.php?tex=Rumus ABC: $$x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}$$&wrap=500
 *   latex2.php?tex=\frac{a}{b}          (cara lama, tanpa $)
 *
 * Butuh latex.php dan folder fonts/katex di folder yang sama.
 */

declare(strict_types=1);

define('LATEX_LIB_ONLY', true);
if (!is_file(__DIR__ . '/latex.php')) {
    http_response_code(200);
    header('Content-Type: text/plain; charset=utf-8');
    echo "latex2.php membutuhkan latex.php di folder yang sama (" . __DIR__ . ").\n";
    exit;
}
require __DIR__ . '/latex.php';

// ============================================================ masukan
function l2Input(): ?string
{
    $v = rawParam(['tex', 'latex', 'q', 'eq', 'text']);
    if ($v === null && isset($_POST['tex']) && is_string($_POST['tex'])) $v = $_POST['tex'];
    return ($v === null || trim($v) === '') ? null : str_replace(["\r\n", "\r"], "\n", $v);
}
function l2Param(string $k, $d = null)
{
    if (isset($_GET[$k]) && is_string($_GET[$k]) && $_GET[$k] !== '') return $_GET[$k];
    if (isset($_POST[$k]) && is_string($_POST[$k]) && $_POST[$k] !== '') return $_POST[$k];
    return $d;
}
function l2Bool(string $k, bool $d): bool
{
    $v = l2Param($k); if ($v === null) return $d;
    return !in_array(strtolower($v), ['0', 'false', 'no', 'off', 'tidak'], true);
}

// ============================================================ pemisah teks / rumus
/**
 * Pecah masukan menjadi segmen ['text', s] | ['inline', s] | ['display', s].
 * $found diisi true bila ada penanda rumus.
 */
function l2Split(string $s, bool &$found, array &$errors): array
{
    $out = []; $buf = ''; $i = 0; $n = strlen($s); $found = false;
    $flush = function () use (&$buf, &$out) { if ($buf !== '') { $out[] = ['text', $buf]; $buf = ''; } };
    // cari penutup yang tidak didahului backslash
    $findClose = function (string $close, int $from) use ($s): int {
        $pos = $from;
        while (($pos = strpos($s, $close, $pos)) !== false) {
            $bs = 0; for ($k = $pos - 1; $k >= 0 && $s[$k] === '\\'; $k--) $bs++;
            if ($bs % 2 === 0) return $pos;
            $pos++;
        }
        return -1;
    };
    while ($i < $n) {
        $c = $s[$i];
        if ($c === '\\' && $i + 1 < $n) {
            $nx = $s[$i + 1];
            if ($nx === '$' || $nx === '\\') { $buf .= '\\' . $nx; $i += 2; continue; }
            if ($nx === '(' || $nx === '[') {
                $close = $nx === '(' ? '\\)' : '\\]';
                $j = $findClose($close, $i + 2);
                if ($j < 0) { $errors[] = "penutup $close tidak ditemukan"; $buf .= substr($s, $i, 2); $i += 2; continue; }
                $flush(); $found = true;
                $out[] = [$nx === '(' ? 'inline' : 'display', substr($s, $i + 2, $j - $i - 2)];
                $i = $j + 2; continue;
            }
            if (preg_match('/\G\\\\begin\{(equation|align|gather|multline|eqnarray|displaymath|math)(\*?)\}/', $s, $m, 0, $i)) {
                $env = $m[1] . $m[2];
                $endTag = '\\end{' . $env . '}';
                $j = strpos($s, $endTag, $i + strlen($m[0]));
                if ($j === false) { $errors[] = "\\end{{$env}} tidak ditemukan"; $buf .= $m[0]; $i += strlen($m[0]); continue; }
                $flush(); $found = true;
                $inner = substr($s, $i + strlen($m[0]), $j - $i - strlen($m[0]));
                if (in_array($m[1], ['align', 'eqnarray'], true)) $inner = '\\begin{aligned}' . $inner . '\\end{aligned}';
                elseif (in_array($m[1], ['gather', 'multline'], true)) $inner = '\\begin{gathered}' . $inner . '\\end{gathered}';
                $out[] = [$m[1] === 'math' ? 'inline' : 'display', $inner];
                $i = $j + strlen($endTag); continue;
            }
            $buf .= $c; $i++; continue;
        }
        if ($c === '$') {
            $display = $i + 1 < $n && $s[$i + 1] === '$';
            $open = $display ? 2 : 1;
            $j = $findClose($display ? '$$' : '$', $i + $open);
            if ($j < 0) { $errors[] = $display ? 'penutup $$ tidak ditemukan' : 'penutup $ tidak ditemukan'; $found = true; $buf .= '\\$' . ($display ? '\\$' : ''); $i += $open; continue; }
            $flush(); $found = true;
            $out[] = [$display ? 'display' : 'inline', substr($s, $i + $open, $j - $i - $open)];
            $i = $j + $open; continue;
        }
        $buf .= $c; $i++;
    }
    $flush();
    return $out;
}

/** Pecah teks menjadi token: ['w', kata] | ['sp'] | ['br'] | ['par'] — kurung kurawal tidak dipotong. */
function l2TextTokens(string $s): array
{
    $t = []; $w = ''; $d = 0; $n = strlen($s);
    $push = function () use (&$w, &$t) { if ($w !== '') { $t[] = ['w', $w]; $w = ''; } };
    for ($i = 0; $i < $n; $i++) {
        $c = $s[$i];
        if ($c === '\\' && $i + 1 < $n) {
            if ($d === 0 && $s[$i + 1] === '\\') { $push(); $t[] = ['br']; $i++; continue; }
            if ($d === 0 && preg_match('/\G\\\\(newline|par|bigskip|medskip|smallskip)(?![a-zA-Z])/', $s, $m, 0, $i)) {
                $push(); $t[] = [$m[1] === 'newline' ? 'br' : 'par']; $i += strlen($m[0]) - 1; continue;
            }
            $w .= $c . $s[$i + 1]; $i++; continue;
        }
        if ($c === '{') $d++;
        if ($c === '}') $d = max(0, $d - 1);
        if ($d === 0 && ctype_space($c)) {
            $j = $i; $nl = 0;
            while ($j < $n && ctype_space($s[$j])) { if ($s[$j] === "\n") $nl++; $j++; }
            $push();
            $t[] = $nl >= 2 ? ['par'] : ($nl === 1 ? ['br'] : ['sp']);
            $i = $j - 1; continue;
        }
        $w .= $c;
    }
    $push();
    return $t;
}

// ============================================================ tata letak dokumen
function l2Layout(Latex $L, array $segs, ?float $wrapEm, string $align, bool $displayCenter): array
{
    // ubah segmen menjadi aliran potongan
    $stream = [];
    foreach ($segs as $sg) {
        if ($sg[0] === 'text') { foreach (l2TextTokens($sg[1]) as $tk) $stream[] = $tk; }
        else $stream[] = [$sg[0], $sg[1]];
    }

    $space = 0.333;
    $blocks = [];       // ['line', box] | ['display', box] | ['gap', em]
    $cur = []; $curW = 0.0; $pendingSpace = false;
    $flush = function (bool $keepEmpty = false) use (&$cur, &$curW, &$blocks) {
        if ($cur) $blocks[] = ['line', Latex::hbox($cur)];
        elseif ($keepEmpty) $blocks[] = ['line', Latex::box(0, 0, 0)];
        $cur = []; $curW = 0.0;
    };
    $place = function (array $box) use (&$cur, &$curW, &$pendingSpace, $space, $wrapEm, $flush) {
        $sp = ($cur && $pendingSpace) ? $space : 0.0;
        if ($wrapEm !== null && $cur && $curW + $sp + $box['w'] > $wrapEm) { $flush(); $sp = 0.0; }
        $cur[] = [$box, $sp];
        $curW += $sp + $box['w'];
        $pendingSpace = false;
    };

    $prevBr = false;
    foreach ($stream as $tk) {
        switch ($tk[0]) {
            case 'sp': $pendingSpace = true; break;
            case 'br':
                $flush($prevBr); $pendingSpace = false; $prevBr = true; continue 2;
            case 'par':
                $flush(); $blocks[] = ['gap', 0.6]; $pendingSpace = false; break;
            case 'w':
                $nodes = $L->parse('\\text{' . $tk[1] . '}');
                $place($L->layout($nodes, 1));
                break;
            case 'inline':
                if (trim($tk[1]) === '') break;
                $place($L->layout($L->parse($tk[1]), 1));
                break;
            case 'display':
                if (trim($tk[1]) === '') break;
                $flush(); $pendingSpace = false;
                $blocks[] = ['display', $L->layout($L->parse($tk[1]), 0)];
                break;
        }
        $prevBr = false;
    }
    $flush();

    // susun vertikal: baris pertama punya garis dasar di y = 0
    $maxW = 0.0;
    foreach ($blocks as $b) if ($b[0] !== 'gap') $maxW = max($maxW, $b[1]['w']);
    if ($wrapEm !== null && $displayCenter) $maxW = max($maxW, min($wrapEm, $maxW));
    $ops = []; $y = null; $prevD = 0.0; $firstH = 0.0; $bottom = 0.0; $extra = 0.0; $prevType = null;
    foreach ($blocks as $b) {
        if ($b[0] === 'gap') { if ($y !== null) $extra += $b[1]; continue; }
        $box = $b[1];
        $h = max($box['h'], 0.7 * 1.2); $d = max($box['d'], 0.3 * 1.2);
        $isDisp = $b[0] === 'display';
        if ($isDisp || $prevType === 'display') $extra += 0.35;
        if ($y === null) { $y = 0.0; $firstH = $h + ($isDisp ? 0.2 : 0); }
        else {
            $dist = max(1.2, $prevD + $h + 0.1) + $extra;
            $y -= $dist;
        }
        $extra = 0.0;
        if ($isDisp && $displayCenter) $x = ($maxW - $box['w']) / 2;
        elseif ($align === 'center') $x = ($maxW - $box['w']) / 2;
        elseif ($align === 'right') $x = $maxW - $box['w'];
        else $x = 0.0;
        foreach (Latex::moveOps($box['ops'], $x, $y) as $o) $ops[] = $o;
        $prevD = $d; $prevType = $b[0];
        $bottom = $y - $d;
    }
    if ($y === null) return Latex::box(0, 0, 0);
    return ['w' => $maxW, 'h' => $firstH, 'd' => -$bottom + ($prevType === 'display' ? 0.2 : 0), 'ops' => $ops,
            'ic' => 0.0, 'opic' => 0.0, 'skew' => 0.0, 'char' => false];
}

// ============================================================ halaman bantuan
$tex = l2Input();
if ($tex === null) {
    $self = htmlspecialchars(strtok($_SERVER['REQUEST_URI'] ?? 'latex2.php', '?'), ENT_QUOTES);
    $examples = [
        'Akar dari $x^2-5x+6=0$ adalah $x=2$ dan $x=3$.',
        'Rumus kuadrat:' . "\n" . '$$x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$$' . "\n" . 'dengan $a\\neq 0$.',
        'Diketahui $f(x)=3x^2+2x$, maka $f\'(x)=6x+2$ dan $\\int_0^1 f(x)\\,dx = 2$.',
        "\\textbf{Teorema Pythagoras.} Pada segitiga siku-siku berlaku \\[a^2+b^2=c^2.\\]",
        '\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}',
    ];
    ?>
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Teks + LaTeX ke Gambar</title>
<style>
  body { margin:0; font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:#f6f7fb; color:#1d2433; }
  main { max-width:900px; margin:0 auto; padding:32px 20px 60px; }
  h1 { margin:0 0 4px; font-size:26px; } p.lead { color:#5b6476; margin-top:0; }
  .card { background:#fff; border:1px solid #dfe2ea; border-radius:12px; padding:20px; }
  textarea { width:100%; box-sizing:border-box; min-height:120px; font:15px ui-monospace,Consolas,monospace; padding:10px; border:1px solid #dfe2ea; border-radius:8px; }
  .row { display:flex; gap:12px; flex-wrap:wrap; margin:12px 0; align-items:end; }
  .row label { font-size:13px; font-weight:600; display:flex; flex-direction:column; gap:4px; }
  .row input, .row select { padding:7px 9px; border:1px solid #dfe2ea; border-radius:8px; font:inherit; width:110px; }
  #prev { min-height:80px; display:flex; align-items:center; justify-content:center; background:repeating-conic-gradient(#f1f2f6 0 25%, #fff 0 50%) 0 0/16px 16px; border-radius:8px; padding:16px; margin-top:8px; overflow:auto; }
  #url { width:100%; box-sizing:border-box; font:13px ui-monospace,monospace; padding:8px; border:1px solid #dfe2ea; border-radius:8px; margin-top:12px; }
  li { margin:6px 0; } a { color:#6557d2; word-break:break-all; }
  code { background:#eef0f6; padding:1px 5px; border-radius:4px; font-size:13px; }
</style>
</head>
<body>
<main>
  <h1>Teks + LaTeX ke Gambar</h1>
  <p class="lead">Tulis teks biasa dengan rumus di antara <code>$...$</code> (sebaris) atau <code>$$...$$</code> (baris sendiri).
  Kode tanpa <code>$</code> dianggap rumus seluruhnya, seperti <code>latex.php</code>.</p>
<?php foreach (latexProblems() as $pr): ?>
  <p style="background:#fdecea;color:#8c1d18;border:1px solid #f5c2c0;border-radius:8px;padding:10px 14px"><b>Server belum siap:</b> <?= htmlspecialchars($pr) ?> <a href="latex.php?check=1">Cek server</a></p>
<?php endforeach; ?>
  <div class="card">
    <textarea id="tex">Akar dari $x^2-5x+6=0$ adalah $x=2$ dan $x=3$.
Rumus umum:
$$x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}$$</textarea>
    <div class="row">
      <label>Ukuran (px)<input id="size" type="number" value="28" min="8" max="300"></label>
      <label>Lebar bungkus (px)<input id="wrap" type="number" placeholder="tanpa"></label>
      <label>Warna<input id="color" value="black"></label>
      <label>Latar<input id="bg" value="white"></label>
      <label>Rata<select id="align"><option>left</option><option>center</option></select></label>
    </div>
    <div id="prev"><img id="img" alt="pratinjau"></div>
    <input id="url" readonly aria-label="URL gambar">
  </div>
  <h2>Contoh</h2>
  <ul id="ex"></ul>
</main>
<script>
const base = <?= json_encode($self) ?>, $ = id => document.getElementById(id);
<?= 'const ex = ' . json_encode($examples, JSON_UNESCAPED_UNICODE) . ';' ?>
ex.forEach(t => { const li = document.createElement('li'), a = document.createElement('a');
  a.href = base + '?bg=white&tex=' + encodeURIComponent(t); a.textContent = 'latex2.php?tex=' + t.replace(/\n/g, '⏎'); a.target = '_blank';
  li.appendChild(a); $('ex').appendChild(li); });
function upd() {
  const q = new URLSearchParams(); q.set('tex', $('tex').value);
  if ($('size').value !== '28') q.set('size', $('size').value);
  if ($('wrap').value) q.set('wrap', $('wrap').value);
  if ($('color').value && $('color').value !== 'black') q.set('color', $('color').value);
  if ($('bg').value) q.set('bg', $('bg').value);
  if ($('align').value !== 'left') q.set('align', $('align').value);
  const u = new URL(base, location.href).href + '?' + q.toString();
  $('url').value = u; $('img').src = u;
}
let tm; document.querySelectorAll('textarea,input,select').forEach(e => e.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(upd, 250); }));
upd();
</script>
</body>
</html>
<?php
    exit;
}

// ============================================================ render
if ($probs = latexProblems()) { latexFail(implode(' ', $probs) . ' (lihat latex.php?check=1)'); exit; }
$tex = mb_substr($tex, 0, 20000);

$L = new Latex(__DIR__ . '/fonts/katex');
$found = false; $splitErrors = [];
$mode = strtolower((string)l2Param('mode', 'auto'));
$segs = $mode === 'math' ? [] : l2Split($tex, $found, $splitErrors);
$textMode = $mode === 'text' || ($mode === 'auto' && $found);

$size = max(8.0, min(300.0, (float)(l2Param('size') ?? ($textMode ? 28 : 40))));
$format = strtolower((string)l2Param('format', 'png'));
$bgParam = l2Param('bg');
$wParam = l2Param('w') !== null && is_numeric(l2Param('w')) ? (int)l2Param('w') : null;
$pad = l2Param('pad') !== null && is_numeric(l2Param('pad')) ? max(0.0, (float)l2Param('pad')) : round($size * 0.25);
$opt = [
    'size'  => $size,
    'pad'   => $pad,
    'color' => parseColor((string)l2Param('color', '000000')),
    'bg'    => $bgParam !== null && !in_array(strtolower($bgParam), ['transparent', 'none', 'transparan'], true) ? parseColor($bgParam, [255, 255, 255])
              : (in_array($format, ['jpg', 'jpeg'], true) ? [255, 255, 255] : null),
    'w'     => $wParam,
    'h'     => l2Param('h') !== null && is_numeric(l2Param('h')) ? (int)l2Param('h') : null,
    'fit'   => l2Bool('fit', false),
];

try {
    if ($textMode) {
        $wrapPx = l2Param('wrap') !== null && is_numeric(l2Param('wrap')) ? (float)l2Param('wrap') : ($wParam !== null ? $wParam - 2 * $pad : null);
        $wrapEm = $wrapPx !== null && $wrapPx > 0 ? $wrapPx / $size : null;
        $align = strtolower((string)l2Param('align', 'left'));
        $box = l2Layout($L, $segs, $wrapEm, in_array($align, ['center', 'right'], true) ? $align : 'left', true);
        if ($wrapEm !== null && $wParam === null && l2Bool('fullwidth', false)) $box['w'] = max($box['w'], $wrapEm);
    } else {
        $box = $L->layout($L->parse($tex), l2Bool('display', true) ? 0 : 1);
    }
} catch (Throwable $e) {
    $L->errors[] = $e->getMessage();
    $box = $L->layout([['err', 'Error: ' . $e->getMessage()]], 1);
}
$errors = array_values(array_unique(array_merge($splitErrors, $L->errors)));
if ($errors && l2Bool('errors', true)) {
    $msg = new Latex(__DIR__ . '/fonts/katex');
    $eb = $msg->layout([['color', '#c62828', [['textrun', [['t', 'Kesalahan: ' . implode('; ', $errors), 'Main-Regular']]]]]], 2);
    $y = -($box['d'] + 0.3 + $eb['h']);
    $ops = $box['ops'];
    foreach (Latex::moveOps($eb['ops'], 0, $y) as $o) $ops[] = $o;
    $box = ['w' => max($box['w'], $eb['w']), 'h' => $box['h'], 'd' => -$y + $eb['d'], 'ops' => $ops, 'ic' => 0.0, 'opic' => 0.0, 'skew' => 0.0, 'char' => false];
}

[$im, $baseline] = $L->render($box, $opt);

$etag = '"' . md5((string)($_SERVER['QUERY_STRING'] ?? '') . serialize($_POST) . filemtime(__FILE__) . filemtime(__DIR__ . '/latex.php')) . '"';
header('Cache-Control: public, max-age=604800');
header('ETag: ' . $etag);
header('Access-Control-Allow-Origin: *');
header('Access-Control-Expose-Headers: X-Latex-Errors, X-Latex-Baseline, X-Latex-Mode');
header('X-Latex-Mode: ' . ($textMode ? 'text' : 'math'));
header('X-Latex-Baseline: ' . round($baseline, 1));
if ($errors) header('X-Latex-Errors: ' . substr(rawurlencode(implode(' | ', $errors)), 0, 2000));
if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }
if (l2Bool('dl', false)) {
    $fname = preg_replace('/[^\w\-]+/', '_', (string)l2Param('title', 'rumus')) ?: 'rumus';
    header('Content-Disposition: attachment; filename="' . $fname . '.' . ($format === 'jpeg' ? 'jpg' : $format) . '"');
}
switch ($format) {
    case 'jpg': case 'jpeg': header('Content-Type: image/jpeg'); imagejpeg($im, null, 92); break;
    case 'webp': header('Content-Type: image/webp'); imagewebp($im, null, 92); break;
    case 'gif': header('Content-Type: image/gif'); imagetruecolortopalette($im, true, 255); imagegif($im); break;
    default: header('Content-Type: image/png'); imagepng($im, null, 6);
}
imagedestroy($im);
