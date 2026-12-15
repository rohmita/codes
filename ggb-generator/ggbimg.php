<?php
/**
 * ggbimg.php — Menggambar grafik bergaya GeoGebra sebagai gambar PNG (di server, dengan GD).
 *
 * Tidak memakai GeoGebra asli: perintah GeoGebra yang umum ditafsirkan dan digambar sendiri.
 *
 * Contoh:
 *   ggbimg.php?cmd=f(x)=x^2-2x-3;A=(1,-4)&w=600&h=400
 *   ggbimg.php?cmd=x^2+y^2=9;A=(0,0);Segment(A,(3,0))&w=400&h=400&xmin=-5&xmax=5
 *   ggbimg.php?cmd=f(x)=sin(x);Integral(f,0,pi)&xmin=-1&xmax=7&w=700&h=300
 *
 * Parameter: cmd, w/width, h/height, xmin, xmax, ymin, ymax, grid, axes, color, hide,
 *            labels (all|points|none), lw, ps, fs, bg, format (png|jpg|webp), errors, dl
 */

declare(strict_types=1);

if (!function_exists('mb_strlen')) { function mb_strlen($s, $e = null) { return (int)preg_match_all('/./us', (string)$s); } }
if (!function_exists('mb_substr')) { function mb_substr($s, $st, $l = null, $e = null) { $a = preg_split('//u', (string)$s, -1, PREG_SPLIT_NO_EMPTY) ?: []; return implode('', array_slice($a, $st, $l)); } }
if (!function_exists('fdiv')) { function fdiv(float $a, float $b): float { return $b == 0.0 ? ($a == 0.0 ? NAN : ($a > 0 ? INF : -INF)) * ($b === -0.0 ? -1 : 1) : $a / $b; } }

// ============================================================ parameter
function p(string $k, $d = null) { return isset($_GET[$k]) && is_string($_GET[$k]) && $_GET[$k] !== '' ? $_GET[$k] : $d; }
function pbool(string $k, bool $d): bool {
    $v = p($k); if ($v === null) return $d;
    return !in_array(strtolower($v), ['0', 'false', 'no', 'off', 'tidak'], true);
}
function pnum(string $k): ?float { $v = p($k); return ($v !== null && is_numeric($v)) ? (float)$v : null; }

// Baca query mentah supaya '+' tidak berubah menjadi spasi
$rawCmd = [];
foreach (explode('&', (string)($_SERVER['QUERY_STRING'] ?? '')) as $pair) {
    if ($pair === '') continue;
    [$k, $v] = array_pad(explode('=', $pair, 2), 2, '');
    $k = preg_replace('/\[\]$/', '', rawurldecode($k));
    if (in_array($k, ['cmd', 'c', 'f'], true)) $rawCmd[] = [$k, rawurldecode($v)];
}

$W0 = (int)(p('w') ?? p('width') ?? 600);
$H0 = (int)(p('h') ?? p('height') ?? 400);
$W0 = max(50, min(2000, $W0));
$H0 = max(50, min(2000, $H0));

// ============================================================ teks perintah
function splitTop(string $s, string $sep): array {
    $out = []; $buf = ''; $d = 0; $q = false;
    $n = strlen($s);
    for ($i = 0; $i < $n; $i++) {
        $ch = $s[$i];
        if ($ch === '"') $q = !$q;
        elseif (!$q && strpos('([{', $ch) !== false) $d++;
        elseif (!$q && strpos(')]}', $ch) !== false) $d = max(0, $d - 1);
        if (!$q && $d === 0 && strpos($sep, $ch) !== false) { $out[] = trim($buf); $buf = ''; continue; }
        $buf .= $ch;
    }
    $out[] = trim($buf);
    if ($d !== 0 || $q) return array_map('trim', preg_split('/[' . preg_quote($sep, '/') . ']/', $s));
    return $out;
}
function normalize(string $s): string {
    return strtr($s, ['²' => '^2', '³' => '^3', '−' => '-', '·' => '*', '×' => '*', '÷' => '/', 'π' => 'pi',
                      '≤' => '<=', '≥' => '>=', '√' => 'sqrt']);
}

$commands = [];
foreach ($rawCmd as [$k, $v]) {
    $parts = $k === 'c' ? [$v] : splitTop($v, ";\n");
    foreach ($parts as $c) if (trim($c) !== '') $commands[] = normalize(trim($c));
}
$commands = array_slice($commands, 0, 200);

// ============================================================ ekspresi
const BUILTIN = [
    'sin' => 1, 'cos' => 1, 'tan' => 1, 'cot' => 1, 'sec' => 1, 'csc' => 1,
    'asin' => 1, 'acos' => 1, 'atan' => 1, 'arcsin' => 1, 'arccos' => 1, 'arctan' => 1,
    'sinh' => 1, 'cosh' => 1, 'tanh' => 1, 'sqrt' => 1, 'cbrt' => 1, 'abs' => 1,
    'ln' => 1, 'log' => 1, 'lg' => 1, 'ld' => 1, 'exp' => 1, 'floor' => 1, 'ceil' => 1,
    'round' => 1, 'sign' => 1, 'sgn' => 1, 'min' => 2, 'max' => 2, 'nroot' => 2, 'atan2' => 2,
];
const CONSTS = ['pi' => M_PI, 'e' => M_E];

$VARS = [];    // nama => angka
$FUNCS = [];   // nama => ['ast'=>..., 'a'=>?, 'b'=>?]
$POINTS = [];  // nama => [x, y]

function isKnown(string $id, bool $allowY): bool {
    global $VARS, $FUNCS;
    if ($id === 'x' || ($allowY && $id === 'y')) return true;
    if (isset(BUILTIN[$id]) || isset(CONSTS[$id]) || isset($VARS[$id]) || isset($FUNCS[$id])) return true;
    if (substr($id, -1) === "'" && isset($FUNCS[rtrim($id, "'")])) return true;
    return false;
}

function tokenize(string $s, bool $allowY): array {
    $t = []; $i = 0; $n = strlen($s);
    while ($i < $n) {
        $ch = $s[$i];
        if (ctype_space($ch)) { $i++; continue; }
        if (preg_match('/\G(\d+\.?\d*|\.\d+)/', $s, $m, 0, $i)) { $t[] = ['num', (float)$m[1]]; $i += strlen($m[1]); continue; }
        if (preg_match('/\G([A-Za-z]+)(_(?:\{[^}]*\}|[A-Za-z0-9]+))?(\'*)/', $s, $m, 0, $i)) {
            $i += strlen($m[0]);
            if (($m[2] ?? '') !== '' || ($m[3] ?? '') !== '' || isKnown($m[1], $allowY)) { $t[] = ['id', $m[0]]; continue; }
            // pecah "ax" -> a * x bila "ax" tidak dikenal
            $run = $m[1];
            while ($run !== '') {
                for ($L = strlen($run); $L > 0; $L--) {
                    if (isKnown(substr($run, 0, $L), $allowY)) break;
                }
                if ($L === 0) { $t[] = ['id', $run]; break; }
                $t[] = ['id', substr($run, 0, $L)];
                $run = substr($run, $L);
            }
            continue;
        }
        if (strpos('+-*/^(),|', $ch) !== false) { $t[] = ['op', $ch]; $i++; continue; }
        throw new RuntimeException("karakter tidak dikenal '$ch'");
    }
    return $t;
}

final class Parser {
    private array $t; private int $p = 0; private int $abs = 0; private bool $allowY;
    public function __construct(array $tokens, bool $allowY) { $this->t = $tokens; $this->allowY = $allowY; }
    private function peek(): ?array { return $this->t[$this->p] ?? null; }
    private function isOp(string $o): bool { $k = $this->peek(); return $k !== null && $k[0] === 'op' && $k[1] === $o; }
    private function expect(string $o): void { if (!$this->isOp($o)) throw new RuntimeException("diharapkan '$o'"); $this->p++; }
    public function parse(): array {
        if (!$this->t) throw new RuntimeException('ekspresi kosong');
        $e = $this->expr();
        if ($this->p < count($this->t)) throw new RuntimeException('sisa ekspresi tidak terbaca');
        return $e;
    }
    private function expr(): array {
        $a = $this->term();
        while ($this->isOp('+') || $this->isOp('-')) { $o = $this->t[$this->p++][1]; $a = ['bin', $o, $a, $this->term()]; }
        return $a;
    }
    private function startsFactor(): bool {
        $k = $this->peek(); if ($k === null) return false;
        if ($k[0] === 'num' || $k[0] === 'id') return true;
        return $k[1] === '(' || ($k[1] === '|' && $this->abs === 0);
    }
    private function term(): array {
        $a = $this->unary();
        while (true) {
            if ($this->isOp('*') || $this->isOp('/')) { $o = $this->t[$this->p++][1]; $a = ['bin', $o, $a, $this->unary()]; }
            elseif ($this->startsFactor()) { $a = ['bin', '*', $a, $this->power()]; }
            else break;
        }
        return $a;
    }
    private function unary(): array {
        if ($this->isOp('-')) { $this->p++; return ['neg', $this->unary()]; }
        if ($this->isOp('+')) { $this->p++; return $this->unary(); }
        return $this->power();
    }
    private function power(): array {
        $b = $this->primary();
        if ($this->isOp('^')) { $this->p++; return ['bin', '^', $b, $this->unary()]; }
        return $b;
    }
    private function primary(): array {
        global $VARS, $FUNCS;
        $k = $this->peek();
        if ($k === null) throw new RuntimeException('ekspresi terpotong');
        $this->p++;
        if ($k[0] === 'num') return ['n', $k[1]];
        if ($k[0] === 'op' && $k[1] === '(') { $e = $this->expr(); $this->expect(')'); return $e; }
        if ($k[0] === 'op' && $k[1] === '|') { $this->abs++; $e = $this->expr(); $this->expect('|'); $this->abs--; return ['call', 'abs', [$e]]; }
        if ($k[0] !== 'id') throw new RuntimeException("'{$k[1]}' tidak terduga");
        $id = $k[1];
        if ($id === 'x') return ['x'];
        if ($id === 'y' && $this->allowY) return ['y'];
        if (isset(CONSTS[$id]) && !isset($VARS[$id])) return ['n', CONSTS[$id]];
        if (isset($VARS[$id])) return ['n', $VARS[$id]];
        $isDeriv = substr($id, -1) === "'";
        $base = rtrim($id, "'");
        if (isset(BUILTIN[$id]) || isset($FUNCS[$base])) {
            if ($this->isOp('(')) {
                $this->p++;
                $args = [$this->expr()];
                while ($this->isOp(',')) { $this->p++; $args[] = $this->expr(); }
                $this->expect(')');
            } else {
                $args = [$this->power()];   // sin x
            }
            if (isset(BUILTIN[$id])) {
                if (count($args) !== BUILTIN[$id] && !($id === 'log' && count($args) === 2))
                    throw new RuntimeException("$id butuh " . BUILTIN[$id] . ' argumen');
                return ['call', $id, $args];
            }
            return ['ucall', $base, $args[0], strlen($id) - strlen($base)];
        }
        throw new RuntimeException("nama '$id' belum didefinisikan");
    }
}

function parseExpr(string $s, bool $allowY = false): array { return (new Parser(tokenize($s, $allowY), $allowY))->parse(); }

function usesVar(array $n, string $v): bool {
    if ($n[0] === $v) return true;
    foreach ($n as $c) if (is_array($c) && (isset($c[0]) && is_string($c[0]) ? usesVar($c, $v) : array_reduce($c, fn($r, $z) => $r || (is_array($z) && usesVar($z, $v)), false))) return true;
    return false;
}

function ev(array $n, float $x, float $y = 0.0): float {
    switch ($n[0]) {
        case 'n': return $n[1];
        case 'x': return $x;
        case 'y': return $y;
        case 'neg': return -ev($n[1], $x, $y);
        case 'bin':
            $a = ev($n[2], $x, $y); $b = ev($n[3], $x, $y);
            switch ($n[1]) {
                case '+': return $a + $b;
                case '-': return $a - $b;
                case '*': return $a * $b;
                case '/': return fdiv($a, $b);
                case '^':
                    if ($a < 0 && floor($b) != $b) {          // akar ganjil dari bilangan negatif, mis. x^(1/3)
                        $inv = 1 / $b; $r = round($inv);
                        if (abs($inv - $r) < 1e-9 && ((int)$r) % 2 !== 0) return -(( -$a) ** $b);
                        return NAN;
                    }
                    return (float)($a ** $b);
            }
            return NAN;
        case 'call':
            $a = ev($n[2][0], $x, $y);
            $b = isset($n[2][1]) ? ev($n[2][1], $x, $y) : 0.0;
            switch ($n[1]) {
                case 'sin': return sin($a); case 'cos': return cos($a); case 'tan': return tan($a);
                case 'cot': return fdiv(1, tan($a)); case 'sec': return fdiv(1, cos($a)); case 'csc': return fdiv(1, sin($a));
                case 'asin': case 'arcsin': return asin($a);
                case 'acos': case 'arccos': return acos($a);
                case 'atan': case 'arctan': return atan($a);
                case 'atan2': return atan2($a, $b);
                case 'sinh': return sinh($a); case 'cosh': return cosh($a); case 'tanh': return tanh($a);
                case 'sqrt': return $a < 0 ? NAN : sqrt($a);
                case 'cbrt': return $a < 0 ? -((-$a) ** (1 / 3)) : $a ** (1 / 3);
                case 'abs': return abs($a);
                case 'ln': return $a <= 0 ? ($a == 0 ? -INF : NAN) : log($a);
                case 'log': return isset($n[2][1]) ? fdiv(log($b), log($a)) : ($a <= 0 ? NAN : log($a));
                case 'lg': return $a <= 0 ? NAN : log10($a);
                case 'ld': return $a <= 0 ? NAN : log($a, 2);
                case 'exp': return exp($a);
                case 'floor': return floor($a); case 'ceil': return ceil($a); case 'round': return round($a);
                case 'sign': case 'sgn': return $a <=> 0;
                case 'min': return min($a, $b); case 'max': return max($a, $b);
                case 'nroot': return ($a < 0 && ((int)$b) % 2) ? -((-$a) ** (1 / $b)) : ($a < 0 ? NAN : $a ** (1 / $b));
            }
            return NAN;
        case 'ucall':
            return callFunc($n[1], ev($n[2], $x, $y), $n[3]);
    }
    return NAN;
}

function callFunc(string $name, float $t, int $deriv = 0): float {
    global $FUNCS;
    $f = $FUNCS[$name];
    if ($deriv > 0) {
        $h = 1e-4 * max(1.0, abs($t));
        return (callFunc($name, $t + $h, $deriv - 1) - callFunc($name, $t - $h, $deriv - 1)) / (2 * $h);
    }
    if (($f['a'] !== null && $t < $f['a']) || ($f['b'] !== null && $t > $f['b'])) return NAN;
    return ev($f['ast'], $t);
}

function evConst(string $s): float {
    $ast = parseExpr($s);
    if (usesVar($ast, 'x')) throw new RuntimeException("'$s' harus berupa angka");
    $v = ev($ast, 0.0);
    if (!is_finite($v)) throw new RuntimeException("'$s' tidak terdefinisi");
    return $v;
}

// ============================================================ objek
$OBJ = [];        // daftar objek yang digambar
$errors = [];
$auto = 0;        // penghitung nama otomatis

function pointArg(string $s): array {
    global $POINTS;
    $s = trim($s);
    if (isset($POINTS[$s])) return $POINTS[$s];
    if (preg_match('/^\((.*)\)$/s', $s, $m)) {
        $xy = splitTop($m[1], ',');
        if (count($xy) === 2) return [evConst($xy[0]), evConst($xy[1])];
    }
    if (preg_match('/^Midpoint\((.*)\)$/s', $s, $m)) { $a = splitTop($m[1], ','); [$p, $q] = [pointArg($a[0]), pointArg($a[1])]; return [($p[0] + $q[0]) / 2, ($p[1] + $q[1]) / 2]; }
    throw new RuntimeException("titik '$s' tidak dikenal");
}
function funcArg(string $s): string {
    global $FUNCS;
    $s = trim($s);
    if (isset($FUNCS[$s])) return $s;
    return defineFunc(null, $s, null, null, false);
}
function defineFunc(?string $name, string $expr, ?float $a, ?float $b, bool $draw = true): string {
    global $FUNCS, $OBJ, $auto;
    $ast = parseExpr($expr);
    $name = $name ?? ('_f' . (++$auto));
    $FUNCS[$name] = ['ast' => $ast, 'a' => $a, 'b' => $b];
    if ($draw) $OBJ[] = ['t' => 'func', 'name' => $name, 'f' => $name];
    return $name;
}
function addPoint(?string $name, array $xy): void {
    global $POINTS, $OBJ, $auto;
    $label = $name !== null && $name[0] !== '_';
    $name = $name ?? ('_P' . (++$auto));
    $POINTS[$name] = $xy;
    $OBJ[] = ['t' => 'point', 'name' => $name, 'p' => $xy, 'label' => $label];
}

function runCommand(string $c): void {
    global $VARS, $FUNCS, $POINTS, $OBJ, $COLORS;

    // SetColor(obj, "warna")
    if (preg_match('/^SetColor\(\s*([^,]+?)\s*,\s*"?([^"]+?)"?\s*\)$/i', $c, $m)) { $COLORS[$m[1]] = $m[2]; return; }

    // nama: ... atau nama = Perintah(...)
    $name = null; $body = $c;
    if (preg_match('/^([A-Za-z][A-Za-z0-9_]*\'*)\s*:\s*(.+)$/s', $c, $m)) { $name = $m[1]; $body = $m[2]; }
    elseif (preg_match('/^([A-Za-z][A-Za-z0-9_]*)\s*=\s*([A-Z][A-Za-z]*\(.*\))$/s', $c, $m)) { $name = $m[1]; $body = $m[2]; }

    // Perintah(...)
    if (preg_match('/^([A-Z][A-Za-z]*)\((.*)\)$/s', $body, $m) && !isset($FUNCS[$m[1]]) && !isset($POINTS[$m[1]])) {
        runNamed($name, $m[1], splitTop($m[2], ','));
        return;
    }

    // f(x) = ...
    if ($name === null && preg_match('/^([A-Za-z][A-Za-z0-9_]*)\s*\(\s*x\s*\)\s*=\s*(.+)$/s', $body, $m)) {
        defineFunc($m[1], $m[2], null, null); return;
    }
    // y = ...
    if (preg_match('/^y\s*=\s*(.+)$/s', $body, $m) && !preg_match('/(?<![a-z])y(?![a-z])/', $m[1])) {
        defineFunc($name, $m[1], null, null); return;
    }
    // x = c (garis tegak)
    if (preg_match('/^x\s*=\s*([^=]+)$/s', $body, $m) && !preg_match('/[xy]/', preg_replace('/[a-z]{2,}/', '', $m[1]))) {
        $OBJ[] = ['t' => 'vline', 'name' => $name ?? '', 'x' => evConst($m[1])]; return;
    }
    // A = (a, b)
    if (preg_match('/^([A-Za-z][A-Za-z0-9_]*\'*)\s*=\s*(\(.*\))$/s', $body, $m) && count(splitTop(substr($m[2], 1, -1), ',')) === 2) {
        addPoint($m[1], pointArg($m[2])); return;
    }
    if ($name === null && preg_match('/^\(.*\)$/s', $body) && count(splitTop(substr($body, 1, -1), ',')) === 2) {
        addPoint(null, pointArg($body)); return;
    }
    // persamaan implisit: x^2+y^2=9, 2x+3y=6
    if (substr_count($body, '=') === 1 && strpos($body, '<') === false && strpos($body, '>') === false) {
        [$l, $r] = explode('=', $body);
        if (!preg_match('/^\s*[A-Za-z][A-Za-z0-9_]*\s*$/', $l)) {
            $ast = parseExpr('(' . $l . ')-(' . $r . ')', true);
            $OBJ[] = ['t' => 'implicit', 'name' => $name ?? '', 'ast' => $ast];
            return;
        }
        // a = ekspresi
        $nm = trim($l);
        $ast = parseExpr($r);
        if (usesVar($ast, 'x')) { defineFunc($nm, $r, null, null); return; }
        $VARS[$nm] = ev($ast, 0.0);
        return;
    }
    // ekspresi lepas mengandung x -> fungsi
    $ast = parseExpr($body);
    if (usesVar($ast, 'x')) { defineFunc($name, $body, null, null); return; }
    if ($name !== null) { $VARS[$name] = ev($ast, 0.0); return; }
    throw new RuntimeException('tidak ada yang digambar');
}

function runNamed(?string $name, string $cmd, array $a): void {
    global $OBJ, $FUNCS, $POINTS, $VARS;
    $n = count($a);
    switch (strtolower($cmd)) {
        case 'segment': case 'ruas':
            $OBJ[] = ['t' => 'seg', 'name' => $name ?? '', 'a' => pointArg($a[0]), 'b' => pointArg($a[1])]; return;
        case 'line': case 'garis':
            $OBJ[] = ['t' => 'line', 'name' => $name ?? '', 'a' => pointArg($a[0]), 'b' => pointArg($a[1])]; return;
        case 'ray': case 'sinar':
            $OBJ[] = ['t' => 'ray', 'name' => $name ?? '', 'a' => pointArg($a[0]), 'b' => pointArg($a[1])]; return;
        case 'vector': case 'vektor':
            $OBJ[] = ['t' => 'vec', 'name' => $name ?? '', 'a' => $n === 1 ? [0, 0] : pointArg($a[0]), 'b' => pointArg($a[$n - 1])]; return;
        case 'polygon': case 'poligon': case 'segibanyak':
            if ($n < 3) throw new RuntimeException('Polygon butuh minimal 3 titik');
            $OBJ[] = ['t' => 'poly', 'name' => $name ?? '', 'pts' => array_map('pointArg', $a)]; return;
        case 'circle': case 'lingkaran':
            $c = pointArg($a[0]);
            if ($n === 2) {
                $r = isset($POINTS[trim($a[1])]) || preg_match('/^\(.*,.*\)$/', trim($a[1]))
                    ? hypot(pointArg($a[1])[0] - $c[0], pointArg($a[1])[1] - $c[1]) : evConst($a[1]);
            } elseif ($n === 3) {
                [$p, $q, $s] = [$c, pointArg($a[1]), pointArg($a[2])];
                $d = 2 * ($p[0] * ($q[1] - $s[1]) + $q[0] * ($s[1] - $p[1]) + $s[0] * ($p[1] - $q[1]));
                if (abs($d) < 1e-12) throw new RuntimeException('tiga titik segaris');
                $sq = fn($u) => $u[0] ** 2 + $u[1] ** 2;
                $c = [($sq($p) * ($q[1] - $s[1]) + $sq($q) * ($s[1] - $p[1]) + $sq($s) * ($p[1] - $q[1])) / $d,
                      ($sq($p) * ($s[0] - $q[0]) + $sq($q) * ($p[0] - $s[0]) + $sq($s) * ($q[0] - $p[0])) / $d];
                $r = hypot($p[0] - $c[0], $p[1] - $c[1]);
            } else throw new RuntimeException('Circle(pusat, jari-jari) / Circle(A,B) / Circle(A,B,C)');
            $OBJ[] = ['t' => 'circle', 'name' => $name ?? '', 'c' => $c, 'r' => abs($r)]; return;
        case 'midpoint': case 'titiktengah':
            $p = pointArg($a[0]); $q = pointArg($a[1]);
            addPoint($name, [($p[0] + $q[0]) / 2, ($p[1] + $q[1]) / 2]); return;
        case 'point': case 'titik':
            if ($n === 2) { addPoint($name, [evConst($a[0]), evConst($a[1])]); return; }
            // Point(f, x0)
            break;
        case 'function': case 'fungsi':
            if ($n !== 3) throw new RuntimeException('Function(ekspresi, a, b)');
            defineFunc($name, $a[0], evConst($a[1]), evConst($a[2])); return;
        case 'derivative': case 'turunan':
            $f = funcArg($a[0]);
            global $auto;
            $nm = $name ?? ($f[0] !== '_' ? $f . "'" : '_d' . (++$auto));
            $FUNCS[$nm] = ['ast' => ['ucall', $f, ['x'], 1], 'a' => null, 'b' => null];
            $OBJ[] = ['t' => 'func', 'name' => $nm[0] === '_' ? '' : $nm, 'f' => $nm];
            return;
        case 'tangent': case 'singgung':
            // Tangent(x0 | A, f)
            $f = funcArg($a[1]);
            $x0 = isset($POINTS[trim($a[0])]) || preg_match('/^\(.*\)$/', trim($a[0])) ? pointArg($a[0])[0] : evConst($a[0]);
            $y0 = callFunc($f, $x0); $m = callFunc($f, $x0, 1);
            if (!is_finite($y0) || !is_finite($m)) throw new RuntimeException('garis singgung tidak terdefinisi');
            $OBJ[] = ['t' => 'line', 'name' => $name ?? '', 'a' => [$x0, $y0], 'b' => [$x0 + 1, $y0 + $m]]; return;
        case 'integral':
            if ($n !== 3) throw new RuntimeException('Integral(f, a, b)');
            $f = funcArg($a[0]); $lo = evConst($a[1]); $hi = evConst($a[2]);
            $N = 400; $h = ($hi - $lo) / $N; $s = callFunc($f, $lo) + callFunc($f, $hi);
            for ($i = 1; $i < $N; $i++) $s += ($i % 2 ? 4 : 2) * callFunc($f, $lo + $i * $h);
            $val = $s * $h / 3;
            if ($name !== null) $VARS[$name] = $val;
            $OBJ[] = ['t' => 'area', 'name' => $name ?? '', 'f' => $f, 'g' => null, 'lo' => $lo, 'hi' => $hi, 'val' => $val];
            if ($f[0] === '_') $OBJ[] = ['t' => 'func', 'name' => '', 'f' => $f];
            return;
        case 'integralbetween':
            if ($n !== 4) throw new RuntimeException('IntegralBetween(f, g, a, b)');
            $f = funcArg($a[0]); $g = funcArg($a[1]); $lo = evConst($a[2]); $hi = evConst($a[3]);
            $N = 400; $h = ($hi - $lo) / $N; $d = fn($t) => callFunc($f, $t) - callFunc($g, $t);
            $s = $d($lo) + $d($hi);
            for ($i = 1; $i < $N; $i++) $s += ($i % 2 ? 4 : 2) * $d($lo + $i * $h);
            $OBJ[] = ['t' => 'area', 'name' => $name ?? '', 'f' => $f, 'g' => $g, 'lo' => $lo, 'hi' => $hi, 'val' => $s * $h / 3];
            return;
        case 'text': case 'teks':
            if (!preg_match('/^"(.*)"$/s', trim($a[0]), $m)) throw new RuntimeException('Text("teks", posisi)');
            $OBJ[] = ['t' => 'text', 'name' => $name ?? '', 's' => $m[1], 'p' => $n > 1 ? pointArg($a[1]) : [0, 0]]; return;
        case 'slider':
            // tidak interaktif di gambar: pakai nilai min (atau parameter URL bernama sama)
            $VARS[$name ?? 'a'] = isset($_GET[$name]) && is_numeric($_GET[$name]) ? (float)$_GET[$name] : evConst($a[0]);
            return;
    }
    throw new RuntimeException("perintah $cmd belum didukung");
}

// warna per objek dari parameter color=f:red,A:#0055ff
$COLORS = [];
if (($cp = p('color')) !== null) {
    foreach (explode(',', $cp) as $pair) {
        [$o, $col] = array_pad(explode(':', $pair, 2), 2, '');
        if (trim($o) !== '' && trim($col) !== '') $COLORS[trim($o)] = trim($col);
    }
}
// nilai slider/variabel dari URL bisa menimpa, mis. ?cmd=f(x)=a x^2&a=3 (setelah 'a=Slider(...)')
foreach ($commands as $c) {
    try { runCommand($c); }
    catch (Throwable $e) { $errors[] = $c . ' — ' . $e->getMessage(); }
}
$hide = array_filter(array_map('trim', explode(',', (string)p('hide', ''))));

// ============================================================ jendela tampilan
$xmin = pnum('xmin'); $xmax = pnum('xmax'); $ymin = pnum('ymin'); $ymax = pnum('ymax');
if ($xmin === null && $xmax === null) { $xmin = -10; $xmax = 10; if ($ymin !== null && $ymax !== null) { $cx = 0; $half = ($ymax - $ymin) * $W0 / $H0 / 2; $xmin = $cx - $half; $xmax = $cx + $half; } }
elseif ($xmin === null) $xmin = $xmax - 20;
elseif ($xmax === null) $xmax = $xmin + 20;
if ($xmax <= $xmin) [$xmin, $xmax] = [-10, 10];
if ($ymin === null && $ymax === null) { $half = ($xmax - $xmin) * $H0 / $W0 / 2; $ymin = -$half; $ymax = $half; }
elseif ($ymin === null) $ymin = $ymax - ($xmax - $xmin) * $H0 / $W0;
elseif ($ymax === null) $ymax = $ymin + ($xmax - $xmin) * $H0 / $W0;
if ($ymax <= $ymin) { $half = ($xmax - $xmin) * $H0 / $W0 / 2; $ymin = -$half; $ymax = $half; }

// ============================================================ gambar
$S = ($W0 * $H0 > 1500000) ? 1 : 2;          // supersampling untuk garis halus
$W = $W0 * $S; $H = $H0 * $S;
$lw = max(0.5, min(10.0, (float)(p('lw') ?? 2.5)));
$ps = max(1.0, min(15.0, (float)(p('ps') ?? 4)));
$fs = max(6.0, min(30.0, (float)(p('fs') ?? 10)));

$im = imagecreatetruecolor($W, $H);
imagealphablending($im, true);

function rgb(string $c): array {
    static $names = ['red' => 'd32f2f', 'merah' => 'd32f2f', 'blue' => '1565c0', 'biru' => '1565c0', 'green' => '2e7d32', 'hijau' => '2e7d32',
        'black' => '000000', 'hitam' => '000000', 'white' => 'ffffff', 'putih' => 'ffffff', 'orange' => 'ef6c00', 'oranye' => 'ef6c00', 'jingga' => 'ef6c00',
        'purple' => '6a1b9a', 'ungu' => '6a1b9a', 'violet' => '6a1b9a', 'gray' => '757575', 'grey' => '757575', 'abu' => '757575',
        'brown' => '6d4c41', 'coklat' => '6d4c41', 'cokelat' => '6d4c41', 'pink' => 'e91e63', 'magenta' => 'c2185b', 'cyan' => '00acc1',
        'yellow' => 'f9a825', 'kuning' => 'f9a825', 'teal' => '00796b', 'navy' => '1a237e', 'lime' => '9e9d24', 'gold' => 'c79100'];
    $c = strtolower(trim($c));
    $c = $names[$c] ?? ltrim($c, '#');
    if (preg_match('/^[0-9a-f]{3}$/', $c)) $c = $c[0] . $c[0] . $c[1] . $c[1] . $c[2] . $c[2];
    if (!preg_match('/^[0-9a-f]{6}$/', $c)) $c = '000000';
    return [hexdec(substr($c, 0, 2)), hexdec(substr($c, 2, 2)), hexdec(substr($c, 4, 2))];
}
function col($im, array $rgb, int $alpha = 0): int { return imagecolorallocatealpha($im, $rgb[0], $rgb[1], $rgb[2], $alpha); }

$bg = rgb(p('bg', 'ffffff'));
imagefill($im, 0, 0, col($im, $bg));

$X = fn(float $x): float => ($x - $xmin) / ($xmax - $xmin) * $W;
$Y = fn(float $y): float => $H - ($y - $ymin) / ($ymax - $ymin) * $H;
$clip = fn(float $v, int $lim): int => (int)round(max(-4 * $lim, min(5 * $lim, $v)));

function niceStep(float $range, float $px): float {
    $raw = $range / max(1, $px / 75);
    $p = 10 ** floor(log10($raw)); $m = $raw / $p;
    return ($m < 1.5 ? 1 : ($m < 3.5 ? 2 : ($m < 7.5 ? 5 : 10))) * $p;
}
$sx = niceStep($xmax - $xmin, $W0);
$sy = niceStep($ymax - $ymin, $H0);
if (abs(($xmax - $xmin) / $W0 - ($ymax - $ymin) / $H0) < 1e-9 * ($xmax - $xmin)) $sx = $sy = max($sx, $sy); // skala sama -> grid persegi

// grid
if (pbool('grid', true)) {
    $gMinor = col($im, [235, 235, 235]); $gMajor = col($im, [210, 210, 210]);
    imagesetthickness($im, $S);
    foreach ([[$sx / 5, $gMinor], [$sx, $gMajor]] as [$st, $gc]) {
        if (($xmax - $xmin) / $st > 400) continue;
        for ($v = ceil($xmin / $st) * $st; $v <= $xmax; $v += $st) { $px = (int)round($X($v)); imageline($im, $px, 0, $px, $H, $gc); }
    }
    foreach ([[$sy / 5, $gMinor], [$sy, $gMajor]] as [$st, $gc]) {
        if (($ymax - $ymin) / $st > 400) continue;
        for ($v = ceil($ymin / $st) * $st; $v <= $ymax; $v += $st) { $py = (int)round($Y($v)); imageline($im, 0, $py, $W, $py, $gc); }
    }
}

// sumbu
$showAxes = pbool('axes', true);
$ax = $Y(0.0); $ay = $X(0.0);
if ($showAxes) {
    $ac = col($im, [37, 37, 37]);
    imagesetthickness($im, (int)max(1, round(1.2 * $S)));
    $a = 5 * $S;
    if ($ax >= 0 && $ax <= $H) {
        imageline($im, 0, (int)round($ax), $W, (int)round($ax), $ac);
        imagefilledpolygon($im, ...polyArgs([$W, (int)round($ax), $W - 2 * $a, (int)round($ax - $a), $W - 2 * $a, (int)round($ax + $a)], $ac));
        for ($v = ceil($xmin / $sx) * $sx; $v <= $xmax; $v += $sx) { $px = (int)round($X($v)); imageline($im, $px, (int)round($ax - 2 * $S), $px, (int)round($ax + 2 * $S), $ac); }
    }
    if ($ay >= 0 && $ay <= $W) {
        imageline($im, (int)round($ay), 0, (int)round($ay), $H, $ac);
        imagefilledpolygon($im, ...polyArgs([(int)round($ay), 0, (int)round($ay - $a), 2 * $a, (int)round($ay + $a), 2 * $a], $ac));
        for ($v = ceil($ymin / $sy) * $sy; $v <= $ymax; $v += $sy) { $py = (int)round($Y($v)); imageline($im, (int)round($ay - 2 * $S), $py, (int)round($ay + 2 * $S), $py, $ac); }
    }
}

function polyArgs(array $pts, int $c): array {
    return PHP_VERSION_ID >= 80000 ? [$pts, $c] : [$pts, intdiv(count($pts), 2), $c];
}

// warna bawaan bergilir seperti GeoGebra
$palette = ['1565c0', 'c62828', '2e7d32', '6a1b9a', 'ef6c00', '00838f', 'ad1457', '4e342e'];
$pi = 0;
$labels = []; // [x, y, teks, rgb] dalam koordinat 1x
$labelMode = strtolower((string)p('labels', 'points'));

$drawPolyline = function (array $pts, int $c) use ($im, $W, $H, $clip): void {
    for ($i = 1, $n = count($pts); $i < $n; $i++) {
        if ($pts[$i - 1] === null || $pts[$i] === null) continue;
        imageline($im, $clip($pts[$i - 1][0], $W), $clip($pts[$i - 1][1], $H), $clip($pts[$i][0], $W), $clip($pts[$i][1], $H), $c);
    }
};
$lineThroughView = function (array $a, array $b) use ($xmin, $xmax, $ymin, $ymax): ?array {
    $dx = $b[0] - $a[0]; $dy = $b[1] - $a[1];
    if (abs($dx) < 1e-15 && abs($dy) < 1e-15) return null;
    $big = 10 * max($xmax - $xmin, $ymax - $ymin) + abs($a[0]) + abs($a[1]);
    $len = hypot($dx, $dy);
    return [[$a[0] - $dx / $len * $big, $a[1] - $dy / $len * $big], [$a[0] + $dx / $len * $big, $a[1] + $dy / $len * $big]];
};

// warna bawaan ditetapkan menurut urutan definisi
foreach ($OBJ as $i => $o) {
    if ($o['t'] === 'point') $OBJ[$i]['rgb'] = rgb($COLORS[$o['name']] ?? '1565c0');
    elseif ($o['t'] === 'text') $OBJ[$i]['rgb'] = rgb($COLORS[$o['name']] ?? '000000');
    elseif ($o['t'] === 'area' && !isset($COLORS[$o['name']])) {
        $OBJ[$i]['rgb'] = null;   // diisi warna fungsinya di bawah
    }
    else {
        $key = $o['name'] !== '' ? $o['name'] : ($o['f'] ?? '');
        $OBJ[$i]['rgb'] = rgb($COLORS[$key] ?? ($COLORS[$o['f'] ?? ''] ?? $palette[$pi++ % count($palette)]));
    }
}
$funcRgb = [];
foreach ($OBJ as $o) if ($o['t'] === 'func') $funcRgb[$o['f']] = $o['rgb'];
foreach ($OBJ as $i => $o) if ($o['t'] === 'area' && $o['rgb'] === null) $OBJ[$i]['rgb'] = $funcRgb[$o['f']] ?? rgb($palette[$pi++ % count($palette)]);
$sorted = $OBJ;
usort($sorted, function ($p, $q) {
    $rank = ['area' => 0, 'poly' => 1, 'point' => 3, 'text' => 4];
    return ($rank[$p['t']] ?? 2) <=> ($rank[$q['t']] ?? 2);
});

$thick = (int)max(1, round($lw * $S));
foreach ($sorted as $o) {
    if ($o['name'] !== '' && in_array($o['name'], $hide, true)) continue;
    if (isset($o['f']) && in_array($o['f'], $hide, true)) continue;
    $c = col($im, $o['rgb']);
    $fill = col($im, $o['rgb'], 95);
    imagesetthickness($im, $thick);
    switch ($o['t']) {
        case 'func':
            $pts = []; $prev = null;
            $f = $FUNCS[$o['f']];
            $n = $W;
            for ($i = 0; $i <= $n; $i++) {
                $x = $xmin + ($xmax - $xmin) * $i / $n;
                $y = callFunc($o['f'], $x);
                if (!is_finite($y)) { $pts[] = null; $prev = null; continue; }
                $pt = [$X($x), $Y($y)];
                if ($prev !== null && (($prev[1] < -$H && $pt[1] > 2 * $H) || ($prev[1] > 2 * $H && $pt[1] < -$H))) $pts[] = null; // asimtot
                $pts[] = $pt; $prev = $pt;
            }
            $drawPolyline($pts, $c);
            if ($labelMode === 'all' && $o['name'] !== '' && $o['name'][0] !== '_') {
                for ($i = (int)($n * 0.85); $i > 0; $i--) {
                    if ($pts[$i] !== null && $pts[$i][1] > 10 * $S && $pts[$i][1] < $H - 10 * $S) { $labels[] = [$pts[$i][0] / $S + 4, $pts[$i][1] / $S - 6, $o['name'], $o['rgb']]; break; }
                }
            }
            break;
        case 'vline':
            $px = $X($o['x']); imageline($im, (int)round($px), 0, (int)round($px), $H, $c); break;
        case 'seg': case 'vec': case 'line': case 'ray':
            [$a, $b] = [$o['a'], $o['b']];
            if ($o['t'] === 'line') { $ab = $lineThroughView($a, $b); if (!$ab) break; [$a, $b] = $ab; }
            if ($o['t'] === 'ray') { $ab = $lineThroughView($a, $b); if (!$ab) break; $b = $ab[1]; }
            imageline($im, $clip($X($a[0]), $W), $clip($Y($a[1]), $H), $clip($X($b[0]), $W), $clip($Y($b[1]), $H), $c);
            if ($o['t'] === 'vec') {
                $bx = $X($b[0]); $by = $Y($b[1]); $ang = atan2($by - $Y($a[1]), $bx - $X($a[0])); $L = 12 * $S; $wd = 0.4;
                imagefilledpolygon($im, ...polyArgs([(int)$bx, (int)$by,
                    (int)($bx - $L * cos($ang - $wd)), (int)($by - $L * sin($ang - $wd)),
                    (int)($bx - $L * cos($ang + $wd)), (int)($by - $L * sin($ang + $wd))], $c));
            }
            if ($labelMode === 'all' && $o['name'] !== '') $labels[] = [($X($o['a'][0]) + $X($o['b'][0])) / 2 / $S + 5, ($Y($o['a'][1]) + $Y($o['b'][1])) / 2 / $S - 5, $o['name'], $o['rgb']];
            break;
        case 'poly':
            $pp = [];
            foreach ($o['pts'] as $q) { $pp[] = $clip($X($q[0]), $W); $pp[] = $clip($Y($q[1]), $H); }
            imagefilledpolygon($im, ...polyArgs($pp, $fill));
            imagepolygon($im, ...polyArgs($pp, $c));
            break;
        case 'circle':
            $pts = [];
            for ($k = 0; $k <= 360; $k++) { $t = $k / 360 * 2 * M_PI; $pts[] = [$X($o['c'][0] + $o['r'] * cos($t)), $Y($o['c'][1] + $o['r'] * sin($t))]; }
            $drawPolyline($pts, $c);
            break;
        case 'implicit':
            $cell = 3 * $S; $nx = (int)ceil($W / $cell); $ny = (int)ceil($H / $cell);
            $vals = [];
            for ($j = 0; $j <= $ny; $j++) for ($i = 0; $i <= $nx; $i++) {
                $x = $xmin + ($xmax - $xmin) * $i * $cell / $W; $y = $ymax - ($ymax - $ymin) * $j * $cell / $H;
                $vals[$j][$i] = ev($o['ast'], $x, $y);
            }
            $lerp = fn($a, $b) => ($a - $b) == 0 ? 0.5 : $a / ($a - $b);
            for ($j = 0; $j < $ny; $j++) for ($i = 0; $i < $nx; $i++) {
                $v = [$vals[$j][$i], $vals[$j][$i + 1], $vals[$j + 1][$i + 1], $vals[$j + 1][$i]];
                if (!is_finite($v[0]) || !is_finite($v[1]) || !is_finite($v[2]) || !is_finite($v[3])) continue;
                $x0 = $i * $cell; $y0 = $j * $cell;
                $e = [];
                if (($v[0] > 0) !== ($v[1] > 0)) $e[] = [$x0 + $cell * $lerp($v[0], $v[1]), $y0];
                if (($v[1] > 0) !== ($v[2] > 0)) $e[] = [$x0 + $cell, $y0 + $cell * $lerp($v[1], $v[2])];
                if (($v[3] > 0) !== ($v[2] > 0)) $e[] = [$x0 + $cell * $lerp($v[3], $v[2]), $y0 + $cell];
                if (($v[0] > 0) !== ($v[3] > 0)) $e[] = [$x0, $y0 + $cell * $lerp($v[0], $v[3])];
                // abaikan "lompatan" tanda (mis. 1/x) yang bukan kurva
                $mx = max(array_map('abs', $v));
                if ($mx > 1e6) continue;
                for ($k = 0; $k + 1 < count($e); $k += 2)
                    imageline($im, (int)round($e[$k][0]), (int)round($e[$k][1]), (int)round($e[$k + 1][0]), (int)round($e[$k + 1][1]), $c);
            }
            break;
        case 'area':
            $lo = max($o['lo'], $xmin - ($xmax - $xmin)); $hi = min($o['hi'], $xmax + ($xmax - $xmin));
            $N = max(2, (int)(($X($hi) - $X($lo)) / 2)); $top = []; $bot = [];
            for ($i = 0; $i <= $N; $i++) {
                $x = $lo + ($hi - $lo) * $i / $N;
                $y1 = callFunc($o['f'], $x); $y2 = $o['g'] ? callFunc($o['g'], $x) : 0.0;
                if (!is_finite($y1) || !is_finite($y2)) continue;
                $top[] = [$X($x), $Y($y1)]; $bot[] = [$X($x), $Y($y2)];
            }
            if (count($top) >= 2) {
                $pp = [];
                foreach (array_merge($top, array_reverse($bot)) as $q) { $pp[] = $clip($q[0], $W); $pp[] = $clip($q[1], $H); }
                imagefilledpolygon($im, ...polyArgs($pp, col($im, $o['rgb'], 80)));
            }
            if ($o['name'] !== '' && $labelMode !== 'none') {
                $mx = ($o['lo'] + $o['hi']) / 2;
                $labels[] = [$X($mx) / $S - 20, $Y(callFunc($o['f'], $mx) / 2) / $S, $o['name'] . ' = ' . fmt($o['val']), $o['rgb']];
            }
            break;
        case 'point':
            $px = $X($o['p'][0]); $py = $Y($o['p'][1]); $r = $ps * $S;
            imagefilledellipse($im, (int)round($px), (int)round($py), (int)round(2 * $r + 2 * $S), (int)round(2 * $r + 2 * $S), col($im, [max(0, $o['rgb'][0] - 60), max(0, $o['rgb'][1] - 60), max(0, $o['rgb'][2] - 60)]));
            imagefilledellipse($im, (int)round($px), (int)round($py), (int)round(2 * $r), (int)round(2 * $r), $c);
            if ($o['label'] && $labelMode !== 'none' && $px >= 0 && $px <= $W && $py >= 0 && $py <= $H) $labels[] = [$px / $S + $ps + 3, $py / $S - $ps - 3, $o['name'], $o['rgb']];
            break;
        case 'text':
            $labels[] = [$X($o['p'][0]) / $S, $Y($o['p'][1]) / $S, $o['s'], $o['rgb']];
            break;
    }
}

function fmt(float $v, int $dec = 2): string {
    $s = number_format($v, $dec, '.', '');
    if (strpos($s, '.') !== false) $s = rtrim(rtrim($s, '0'), '.');
    return $s === '-0' ? '0' : $s;
}

// ============================================================ perkecil + teks
if ($S > 1) {
    $out = imagecreatetruecolor($W0, $H0);
    imagecopyresampled($out, $im, 0, 0, 0, 0, $W0, $H0, $W, $H);
    imagedestroy($im);
    $im = $out;
}

$font = null;
foreach ([__DIR__ . '/fonts/DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf',
          '/usr/share/fonts/TTF/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
          'C:/Windows/Fonts/arial.ttf', '/Library/Fonts/Arial.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf'] as $f) {
    if (is_file($f)) { $font = $f; break; }
}
function text($im, float $x, float $y, string $s, array $rgb, float $size, ?string $font, bool $halo = true): void {
    $c = col($im, $rgb);
    if ($font && function_exists('imagettftext')) {
        if ($halo) { $w = col($im, [255, 255, 255], 30); foreach ([[-1, 0], [1, 0], [0, -1], [0, 1]] as [$dx, $dy]) imagettftext($im, $size, 0, (int)$x + $dx, (int)$y + $dy, $w, $font, $s); }
        imagettftext($im, $size, 0, (int)$x, (int)$y, $c, $font, $s);
    } else {
        imagestring($im, $size >= 11 ? 4 : 3, (int)$x, (int)$y - 12, $s, $c);
    }
}
function textWidth(string $s, float $size, ?string $font): int {
    if ($font && function_exists('imagettfbbox')) { $b = imagettfbbox($size, 0, $font, $s); return $b[2] - $b[0]; }
    return strlen($s) * ($size >= 11 ? 8 : 7);
}

// label angka sumbu
if ($showAxes) {
    $tc = [80, 80, 80];
    $axY = $ax / $S; $ayX = $ay / $S;
    $rowY = max($fs + 2, min($H0 - 4, $axY + $fs + 5));
    for ($v = ceil($xmin / $sx) * $sx; $v <= $xmax; $v += $sx) {
        if (abs($v) < $sx * 1e-6) continue;
        $s = fmt($v, 6); $tw = textWidth($s, $fs, $font);
        $px = ($v - $xmin) / ($xmax - $xmin) * $W0 - $tw / 2;
        if ($px < 2 || $px + $tw > $W0 - 2) continue;
        text($im, $px, $rowY, $s, $tc, $fs, $font);
    }
    for ($v = ceil($ymin / $sy) * $sy; $v <= $ymax; $v += $sy) {
        if (abs($v) < $sy * 1e-6) continue;
        $s = fmt($v, 6); $tw = textWidth($s, $fs, $font);
        $py = $H0 - ($v - $ymin) / ($ymax - $ymin) * $H0 + $fs / 2;
        if ($py < $fs + 2 || $py > $H0 - 2) continue;
        $px = min($W0 - $tw - 3, max(3, $ayX - $tw - 5));
        text($im, $px, $py, $s, $tc, $fs, $font);
    }
    if ($axY >= 0 && $axY <= $H0 && $ayX >= 0 && $ayX <= $W0) text($im, $ayX - textWidth('0', $fs, $font) - 5, $axY + $fs + 5, '0', $tc, $fs, $font);
}

foreach ($labels as [$lx, $ly, $s, $rgb]) {
    $tw = textWidth($s, $fs + 1, $font);
    text($im, min($W0 - $tw - 2, max(2, $lx)), min($H0 - 3, max($fs + 3, $ly)), $s, $rgb, $fs + 1, $font);
}

if ($errors && pbool('errors', true)) {
    $y = $H0 - 6 - (count($errors) - 1) * ($fs + 5);
    foreach ($errors as $e) {
        while (mb_strlen($e) > 5 && textWidth('⚠ ' . $e, $fs, $font) > $W0 - 12) $e = mb_substr($e, 0, -2) . '…';
        text($im, 6, $y, '⚠ ' . $e, [198, 40, 40], $fs, $font); $y += $fs + 5; }
}

// ============================================================ keluaran
$format = strtolower((string)p('format', 'png'));
$etag = '"' . md5((string)($_SERVER['QUERY_STRING'] ?? '') . filemtime(__FILE__)) . '"';
header('Cache-Control: public, max-age=86400');
header('ETag: ' . $etag);
if ($errors) header('X-GGB-Errors: ' . substr(rawurlencode(implode(' | ', $errors)), 0, 2000));
if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }
$fname = preg_replace('/[^\w\-]+/', '_', (string)p('title', 'geogebra')) ?: 'geogebra';
if (pbool('dl', false)) header('Content-Disposition: attachment; filename="' . $fname . '.' . ($format === 'jpg' ? 'jpg' : $format) . '"');

switch ($format) {
    case 'jpg': case 'jpeg': header('Content-Type: image/jpeg'); imagejpeg($im, null, 92); break;
    case 'webp': header('Content-Type: image/webp'); imagewebp($im, null, 92); break;
    default: header('Content-Type: image/png'); imagepng($im, null, 6);
}
imagedestroy($im);
