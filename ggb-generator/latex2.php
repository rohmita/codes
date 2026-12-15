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
 * Berdiri sendiri: hanya butuh folder fonts/katex di samping file ini (tidak butuh latex.php).
 */

declare(strict_types=1);

@ini_set('display_errors', '0');
if ((int)ini_get('memory_limit') > 0 && (int)ini_get('memory_limit') < 256 && stripos((string)ini_get('memory_limit'), 'G') === false) @ini_set('memory_limit', '256M');
define('LATEX_FONTS', __DIR__ . '/fonts/katex');
define('LATEX_MB_NATIVE', function_exists('mb_substr'));

// ------------------------------------------------------------ pengganti mbstring (bila ekstensi tidak aktif)
if (!function_exists('mb_ord')) {
    function mb_ord($c, $enc = null) {
        $b = array_values(unpack('C*', (string)$c) ?: []); $n = count($b);
        if ($n === 0) return false;
        if ($b[0] < 0x80) return $b[0];
        if (($b[0] & 0xE0) === 0xC0 && $n > 1) return (($b[0] & 0x1F) << 6) | ($b[1] & 0x3F);
        if (($b[0] & 0xF0) === 0xE0 && $n > 2) return (($b[0] & 0x0F) << 12) | (($b[1] & 0x3F) << 6) | ($b[2] & 0x3F);
        if ($n > 3) return (($b[0] & 0x07) << 18) | (($b[1] & 0x3F) << 12) | (($b[2] & 0x3F) << 6) | ($b[3] & 0x3F);
        return false;
    }
}
if (!function_exists('mb_substr')) {
    function mb_substr($s, $start, $len = null, $enc = null) {
        $a = preg_split('//u', (string)$s, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return implode('', array_slice($a, $start, $len));
    }
}
if (!function_exists('mb_strlen')) {
    function mb_strlen($s, $enc = null) { return (int)preg_match_all('/./us', (string)$s); }
}

/** Daftar masalah server yang membuat latex2.php tidak bisa bekerja. */
function latexProblems(): array
{
    $p = [];
    if (!extension_loaded('gd') || !function_exists('imagecreatetruecolor')) $p[] = 'Ekstensi PHP GD tidak aktif. Aktifkan "gd" di pengaturan PHP hosting (cPanel: Select PHP Version → Extensions).';
    elseif (!function_exists('imagettftext')) $p[] = 'GD aktif tetapi tanpa dukungan FreeType (fungsi imagettftext tidak ada). Minta hosting mengaktifkan GD dengan FreeType.';
    if (!function_exists('json_decode')) $p[] = 'Ekstensi PHP json tidak aktif.';
    if (!is_dir(LATEX_FONTS)) {
        $p[] = 'Folder font tidak ditemukan: ' . LATEX_FONTS . ': unggah folder fonts/katex (berisi 16 file .ttf dan metrics.json) ke samping latex2.php.';
    } else {
        if (!is_readable(LATEX_FONTS . '/metrics.json')) $p[] = 'File fonts/katex/metrics.json tidak ada atau tidak bisa dibaca.';
        elseif (function_exists('json_decode') && !is_array(json_decode((string)file_get_contents(LATEX_FONTS . '/metrics.json'), true))) $p[] = 'File fonts/katex/metrics.json rusak (unggah ulang dalam mode biner).';
        $miss = [];
        foreach (['Main-Regular', 'Main-Bold', 'Main-Italic', 'Main-BoldItalic', 'Math-Italic', 'Math-BoldItalic', 'AMS-Regular',
                  'Caligraphic-Regular', 'Fraktur-Regular', 'Script-Regular', 'SansSerif-Regular', 'Typewriter-Regular',
                  'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'] as $f) {
            if (!is_readable(LATEX_FONTS . "/$f.ttf") || filesize(LATEX_FONTS . "/$f.ttf") < 1000) $miss[] = "$f.ttf";
        }
        if ($miss) $p[] = 'File font hilang/rusak di fonts/katex: ' . implode(', ', $miss);
    }
    return $p;
}

/** Kirim pesan kesalahan yang terbaca (gambar bila diminta gambar, selain itu teks), bukan HTTP 500 kosong. */
function latexFail(string $msg): void
{
    while (ob_get_level() > 0) @ob_end_clean();
    if (headers_sent()) { echo "\n" . $msg; return; }
    http_response_code(200);
    header('Cache-Control: no-store');
    header('X-Latex-Errors: ' . substr(rawurlencode($msg), 0, 2000));
    $wantsImage = isset($_GET['tex']) || isset($_GET['latex']) || isset($_GET['q']) || isset($_GET['eq']) || isset($_POST['tex']);
    if ($wantsImage && function_exists('imagecreatetruecolor') && function_exists('imagepng')) {
        $lines = explode("\n", wordwrap('latex2.php: ' . $msg, 90, "\n", true));
        $im = @imagecreatetruecolor(min(800, 20 + 7 * max(array_map('strlen', $lines))), 16 + 15 * count($lines));
        if ($im) {
            imagefill($im, 0, 0, imagecolorallocate($im, 255, 243, 243));
            foreach ($lines as $i => $l) imagestring($im, 3, 10, 8 + 15 * $i, $l, imagecolorallocate($im, 180, 20, 20));
            header('Content-Type: image/png');
            imagepng($im);
            return;
        }
    }
    header('Content-Type: text/plain; charset=utf-8');
    echo "latex2.php tidak bisa membuat gambar.\n\n" . $msg . "\n\nBuka latex2.php?check=1 untuk memeriksa server.\n";
}

register_shutdown_function(function () {
    $e = error_get_last();
    if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR, E_RECOVERABLE_ERROR], true))
        latexFail('PHP error: ' . $e['message'] . ' (baris ' . $e['line'] . ')');
});
set_exception_handler(function ($ex) {
    latexFail(get_class($ex) . ': ' . $ex->getMessage() . ' (baris ' . $ex->getLine() . ')');
});

// ============================================================ parameter
function q(string $k, $d = null) { return isset($_GET[$k]) && is_string($_GET[$k]) && $_GET[$k] !== '' ? $_GET[$k] : $d; }
function qbool(string $k, bool $d): bool {
    $v = q($k); if ($v === null) return $d;
    return !in_array(strtolower($v), ['0', 'false', 'no', 'off', 'tidak'], true);
}

/** Ambil nilai mentah dari query string agar '+' tetap '+' (bukan spasi). */
function rawParam(array $names): ?string {
    foreach (explode('&', (string)($_SERVER['QUERY_STRING'] ?? '')) as $pair) {
        if ($pair === '') continue;
        [$k, $v] = array_pad(explode('=', $pair, 2), 2, '');
        if (in_array(rawurldecode($k), $names, true)) return rawurldecode($v);
    }
    return null;
}

// ============================================================ renderer
final class Latex
{
    // parameter TeX (em, ukuran teks)
    const XH = 0.431, AXIS = 0.25, RULE = 0.04;
    const NUM1 = 0.677, NUM2 = 0.394, NUM3 = 0.444, DENOM1 = 0.686, DENOM2 = 0.345;
    const SUP1 = 0.413, SUP2 = 0.363, SUP3 = 0.289, SUB1 = 0.15, SUB2 = 0.247, SUPDROP = 0.386, SUBDROP = 0.05;
    const DELIM1 = 2.39, DELIM2 = 1.01;
    const BOP1 = 0.111, BOP2 = 0.166, BOP3 = 0.2, BOP4 = 0.6, BOP5 = 0.1;
    const MULT = [1.0, 1.0, 0.7, 0.5]; // D, T, S, SS

    /** @var array */ public $errors = [];
    /** @var array */ private $M;
    /** @var string */ private $dir;
    /** @var string|null */ private $fallbackFont = null;
    /** @var array */ private $fbCache = [];

    // tokenizer / parser
    /** @var array */ private $t = [];
    /** @var int */ private $p = 0;

    public function __construct(string $fontDir)
    {
        $this->dir = rtrim($fontDir, '/') . '/';
        $this->M = json_decode((string)file_get_contents($this->dir . 'metrics.json'), true);
        foreach ([__DIR__ . '/fonts/DejaVuSerif.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',
                  '/usr/share/fonts/dejavu/DejaVuSerif.ttf', '/usr/share/fonts/TTF/DejaVuSerif.ttf',
                  '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf', '/usr/share/fonts/truetype/freefont/FreeSerif.ttf',
                  'C:/Windows/Fonts/times.ttf', '/Library/Fonts/Times New Roman.ttf'] as $f) {
            if (is_file($f)) { $this->fallbackFont = $f; break; }
        }
    }

    // ------------------------------------------------------------ simbol
    const GREEK = ['alpha' => 'α', 'beta' => 'β', 'gamma' => 'γ', 'delta' => 'δ', 'epsilon' => 'ϵ', 'varepsilon' => 'ε',
        'zeta' => 'ζ', 'eta' => 'η', 'theta' => 'θ', 'vartheta' => 'ϑ', 'iota' => 'ι', 'kappa' => 'κ', 'lambda' => 'λ',
        'mu' => 'μ', 'nu' => 'ν', 'xi' => 'ξ', 'pi' => 'π', 'varpi' => 'ϖ', 'rho' => 'ρ', 'varrho' => 'ϱ', 'sigma' => 'σ',
        'varsigma' => 'ς', 'tau' => 'τ', 'upsilon' => 'υ', 'phi' => 'ϕ', 'varphi' => 'φ', 'chi' => 'χ', 'psi' => 'ψ', 'omega' => 'ω'];
    const UGREEK = ['Gamma' => 'Γ', 'Delta' => 'Δ', 'Theta' => 'Θ', 'Lambda' => 'Λ', 'Xi' => 'Ξ', 'Pi' => 'Π', 'Sigma' => 'Σ',
        'Upsilon' => 'Υ', 'Phi' => 'Φ', 'Psi' => 'Ψ', 'Omega' => 'Ω'];
    // nama => [karakter, kelas, font: main|ams]
    const SYM = [
        // relasi
        'le' => ['≤', 'rel'], 'leq' => ['≤', 'rel'], 'ge' => ['≥', 'rel'], 'geq' => ['≥', 'rel'],
        'leqslant' => ['⩽', 'rel', 'ams'], 'geqslant' => ['⩾', 'rel', 'ams'], 'approx' => ['≈', 'rel'], 'equiv' => ['≡', 'rel'],
        'sim' => ['∼', 'rel'], 'simeq' => ['≃', 'rel'], 'cong' => ['≅', 'rel'], 'propto' => ['∝', 'rel'], 'in' => ['∈', 'rel'],
        'ni' => ['∋', 'rel'], 'owns' => ['∋', 'rel'], 'subset' => ['⊂', 'rel'], 'supset' => ['⊃', 'rel'], 'subseteq' => ['⊆', 'rel'],
        'supseteq' => ['⊇', 'rel'], 'to' => ['→', 'rel'], 'rightarrow' => ['→', 'rel'], 'leftarrow' => ['←', 'rel'],
        'gets' => ['←', 'rel'], 'Rightarrow' => ['⇒', 'rel'], 'Leftarrow' => ['⇐', 'rel'], 'Leftrightarrow' => ['⇔', 'rel'],
        'leftrightarrow' => ['↔', 'rel'], 'longrightarrow' => ['⟶', 'rel'], 'longleftarrow' => ['⟵', 'rel'],
        'Longrightarrow' => ['⟹', 'rel'], 'Longleftarrow' => ['⟸', 'rel'], 'Longleftrightarrow' => ['⟺', 'rel'],
        'implies' => ['⟹', 'rel'], 'impliedby' => ['⟸', 'rel'], 'iff' => ['⟺', 'rel'], 'mapsto' => ['↦', 'rel'],
        'uparrow' => ['↑', 'rel'], 'downarrow' => ['↓', 'rel'], 'Uparrow' => ['⇑', 'rel'], 'Downarrow' => ['⇓', 'rel'],
        'nearrow' => ['↗', 'rel'], 'searrow' => ['↘', 'rel'], 'rightleftharpoons' => ['⇌', 'rel'],
        'perp' => ['⊥', 'rel'], 'parallel' => ['∥', 'rel'], 'mid' => ['∣', 'rel'], 'll' => ['≪', 'rel'], 'gg' => ['≫', 'rel'],
        'prec' => ['≺', 'rel'], 'succ' => ['≻', 'rel'], 'models' => ['⊨', 'rel'], 'vdash' => ['⊢', 'rel'], 'asymp' => ['≍', 'rel'],
        'doteq' => ['≐', 'rel'], 'lesssim' => ['≲', 'rel', 'ams'], 'gtrsim' => ['≳', 'rel', 'ams'], 'coloneqq' => ['≔', 'rel'],
        // biner
        'pm' => ['±', 'bin'], 'mp' => ['∓', 'bin'], 'times' => ['×', 'bin'], 'div' => ['÷', 'bin'], 'cdot' => ['⋅', 'bin'],
        'ast' => ['∗', 'bin'], 'star' => ['⋆', 'bin'], 'circ' => ['∘', 'bin'], 'bullet' => ['∙', 'bin'], 'cup' => ['∪', 'bin'],
        'cap' => ['∩', 'bin'], 'setminus' => ['∖', 'bin'], 'wedge' => ['∧', 'bin'], 'land' => ['∧', 'bin'], 'vee' => ['∨', 'bin'],
        'lor' => ['∨', 'bin'], 'oplus' => ['⊕', 'bin'], 'ominus' => ['⊖', 'bin'], 'otimes' => ['⊗', 'bin'], 'odot' => ['⊙', 'bin'],
        'sqcup' => ['⊔', 'bin'], 'sqcap' => ['⊓', 'bin'], 'uplus' => ['⊎', 'bin'], 'diamond' => ['⋄', 'bin'], 'amalg' => ['⨿', 'bin'],
        // biasa
        'infty' => ['∞', 'ord'], 'partial' => ['∂', 'ord'], 'nabla' => ['∇', 'ord'], 'forall' => ['∀', 'ord'],
        'exists' => ['∃', 'ord'], 'nexists' => ['∄', 'ord', 'ams'], 'neg' => ['¬', 'ord'], 'lnot' => ['¬', 'ord'],
        'emptyset' => ['∅', 'ord'], 'varnothing' => ['∅', 'ord', 'ams'], 'angle' => ['∠', 'ord'], 'triangle' => ['△', 'ord'],
        'degree' => ['°', 'ord'], 'prime' => ['′', 'ord'], 'ell' => ['ℓ', 'ord'], 'hbar' => ['ℏ', 'ord'], 'Re' => ['ℜ', 'ord'],
        'Im' => ['ℑ', 'ord'], 'aleph' => ['ℵ', 'ord'], 'wp' => ['℘', 'ord'], 'top' => ['⊤', 'ord'], 'bot' => ['⊥', 'ord'],
        'therefore' => ['∴', 'rel', 'ams'], 'because' => ['∵', 'rel', 'ams'], 'square' => ['□', 'ord', 'ams'],
        'checkmark' => ['✓', 'ord', 'ams'], 'surd' => ['√', 'ord'], 'sharp' => ['♯', 'ord'], 'flat' => ['♭', 'ord'],
        'natural' => ['♮', 'ord'], 'clubsuit' => ['♣', 'ord'], 'heartsuit' => ['♡', 'ord'], 'spadesuit' => ['♠', 'ord'],
        'diamondsuit' => ['♢', 'ord'], 'backslash' => ['\\', 'ord'], 'vert' => ['∣', 'ord'], 'Vert' => ['∥', 'ord'],
        '|' => ['∥', 'ord'], 'imath' => ['ı', 'ord'], 'jmath' => ['ȷ', 'ord'],
        'cdots' => ['⋯', 'inner'], 'ldots' => ['…', 'inner'], 'dots' => ['…', 'inner'], 'dotsc' => ['…', 'inner'],
        'dotsb' => ['⋯', 'inner'], 'vdots' => ['⋮', 'ord'], 'ddots' => ['⋱', 'inner'],
        'colon' => [':', 'punct'], '%' => ['%', 'ord'], '$' => ['$', 'ord'], '#' => ['#', 'ord'], '&' => ['&', 'ord'],
        '_' => ['_', 'ord'],
        // kurung
        '{' => ['{', 'open'], '}' => ['}', 'close'], 'lbrace' => ['{', 'open'], 'rbrace' => ['}', 'close'],
        'langle' => ['⟨', 'open'], 'rangle' => ['⟩', 'close'], 'lfloor' => ['⌊', 'open'], 'rfloor' => ['⌋', 'close'],
        'lceil' => ['⌈', 'open'], 'rceil' => ['⌉', 'close'], 'lvert' => ['∣', 'open'], 'rvert' => ['∣', 'close'],
        'lVert' => ['∥', 'open'], 'rVert' => ['∥', 'close'], 'lbrack' => ['[', 'open'], 'rbrack' => [']', 'close'],
    ];
    // operator besar: [karakter, limit di display?]
    const BIGOP = ['sum' => ['∑', true], 'prod' => ['∏', true], 'coprod' => ['∐', true], 'int' => ['∫', false],
        'iint' => ['∬', false], 'iiint' => ['∭', false], 'oint' => ['∮', false], 'bigcup' => ['⋃', true], 'bigcap' => ['⋂', true],
        'bigvee' => ['⋁', true], 'bigwedge' => ['⋀', true], 'bigoplus' => ['⨁', true], 'bigotimes' => ['⨂', true],
        'bigodot' => ['⨀', true], 'biguplus' => ['⨄', true], 'bigsqcup' => ['⨆', true]];
    // operator teks: limit di display?
    const TEXTOP = ['sin' => 0, 'cos' => 0, 'tan' => 0, 'cot' => 0, 'sec' => 0, 'csc' => 0, 'arcsin' => 0, 'arccos' => 0,
        'arctan' => 0, 'sinh' => 0, 'cosh' => 0, 'tanh' => 0, 'coth' => 0, 'log' => 0, 'ln' => 0, 'lg' => 0, 'exp' => 0,
        'deg' => 0, 'dim' => 0, 'hom' => 0, 'ker' => 0, 'arg' => 0, 'sgn' => 0, 'tg' => 0, 'ctg' => 0, 'cosec' => 0,
        'lim' => 1, 'liminf' => 1, 'limsup' => 1, 'max' => 1, 'min' => 1, 'sup' => 1, 'inf' => 1, 'det' => 1,
        'gcd' => 1, 'Pr' => 1, 'argmax' => 1, 'argmin' => 1];
    const ACCENT = ['hat' => 'ˆ', 'check' => 'ˇ', 'tilde' => '˜', 'acute' => 'ˊ', 'grave' => 'ˋ', 'dot' => '˙',
        'ddot' => '¨', 'breve' => '˘', 'bar' => 'ˉ', 'mathring' => '˚'];
    const FONTCMD = ['mathrm' => 'rm', 'mathbf' => 'bf', 'mathit' => 'it', 'mathbb' => 'bb', 'mathcal' => 'cal',
        'mathfrak' => 'frak', 'mathscr' => 'scr', 'mathsf' => 'sf', 'mathtt' => 'tt', 'boldsymbol' => 'bsym', 'bm' => 'bsym',
        'mathnormal' => null, 'rm' => 'rm', 'bf' => 'bf', 'it' => 'it', 'cal' => 'cal', 'Bbb' => 'bb', 'bold' => 'bf'];
    const TEXTCMD = ['text' => 'Main-Regular', 'textrm' => 'Main-Regular', 'mbox' => 'Main-Regular', 'textnormal' => 'Main-Regular',
        'textbf' => 'Main-Bold', 'textit' => 'Main-Italic', 'textsf' => 'SansSerif-Regular', 'texttt' => 'Typewriter-Regular',
        'textup' => 'Main-Regular', 'emph' => 'Main-Italic'];
    const DELIMS = ['(', ')', '[', ']', '{', '}', '|', '∣', '∥', '‖', '⟨', '⟩', '⌊', '⌋', '⌈', '⌉', '/', '\\', '.', '↑', '↓', '⇑', '⇓'];

    // ============================================================ tokenizer
    private function tokenize(string $s): void
    {
        preg_match_all('/\\\\([a-zA-Z]+)|\\\\(.)|(\s+)|%[^\n]*|(.)/us', $s, $m, PREG_SET_ORDER);
        $this->t = [];
        foreach ($m as $x) {
            if (($x[1] ?? '') !== '') $this->t[] = ['cmd', $x[1]];
            elseif (($x[2] ?? '') !== '') $this->t[] = ['cmd', $x[2]];
            elseif (($x[3] ?? '') !== '') $this->t[] = ['sp', ' '];
            elseif (($x[4] ?? '') !== '') $this->t[] = ['ch', $x[4]];
        }
        $this->p = 0;
    }
    private function peek(): ?array { return $this->t[$this->p] ?? null; }
    private function skipSp(): void { while (($this->t[$this->p][0] ?? '') === 'sp') $this->p++; }
    private function isCh(string $c): bool { $k = $this->peek(); return $k && $k[0] === 'ch' && $k[1] === $c; }
    private function isCmd(string $c): bool { $k = $this->peek(); return $k && $k[0] === 'cmd' && $k[1] === $c; }

    /** Isi kurung kurawal sebagai teks mentah, mis. {red} atau {pmatrix}. */
    private function rawGroup(): string
    {
        $this->skipSp();
        if (!$this->isCh('{')) { $k = $this->t[$this->p++] ?? null; return $k ? ($k[0] === 'cmd' ? '\\' . $k[1] : $k[1]) : ''; }
        $this->p++; $d = 1; $s = '';
        while (($k = $this->t[$this->p++] ?? null) !== null) {
            if ($k[0] === 'ch' && $k[1] === '{') $d++;
            if ($k[0] === 'ch' && $k[1] === '}' && --$d === 0) return $s;
            $s .= $k[0] === 'cmd' ? '\\' . $k[1] : $k[1];
        }
        $this->errors[] = 'kurung { tidak ditutup';
        return $s;
    }
    private function optArg(): ?string
    {
        $save = $this->p; $this->skipSp();
        if (!$this->isCh('[')) { $this->p = $save; return null; }
        $this->p++; $s = ''; $d = 0;
        while (($k = $this->t[$this->p++] ?? null) !== null) {
            if ($k[0] === 'ch' && $k[1] === '{') $d++;
            if ($k[0] === 'ch' && $k[1] === '}') $d--;
            if ($k[0] === 'ch' && $k[1] === ']' && $d === 0) return $s;
            $s .= $k[0] === 'cmd' ? '\\' . $k[1] : $k[1];
        }
        return $s;
    }

    // ============================================================ parser
    public function parse(string $src): array
    {
        $this->tokenize($src);
        $rows = []; $row = [];
        while (true) {
            $row[] = $this->parseList();
            $k = $this->peek();
            if ($k === null) break;
            if ($k[0] === 'ch' && $k[1] === '&') { $this->p++; continue; }
            if ($k[0] === 'cmd' && $k[1] === '\\') { $this->p++; $this->optArg(); $rows[] = $row; $row = []; continue; }
            // '}' berlebih, \right atau \end tanpa pasangan
            $this->errors[] = 'tidak berpasangan: ' . ($k[0] === 'cmd' ? '\\' : '') . $k[1];
            $this->p++;
        }
        $rows[] = $row;
        if (count($rows) === 1 && count($rows[0]) === 1) return $rows[0][0];
        $multiCol = max(array_map('count', $rows)) > 1;
        return [['array', $multiCol ? 'aligned' : 'gathered', $rows, null, []]];
    }

    private function parseList(array $extraStops = []): array
    {
        $out = [];
        while (true) {
            $this->skipSp();
            $k = $this->peek();
            if ($k === null) break;
            if ($k[0] === 'ch' && ($k[1] === '}' || $k[1] === '&' || in_array($k[1], $extraStops, true))) break;
            if ($k[0] === 'cmd' && in_array($k[1], ['\\', 'right', 'end', 'cr'], true)) break;
            if ($k[0] === 'cmd' && in_array($k[1], ['displaystyle', 'textstyle', 'scriptstyle', 'scriptscriptstyle'], true)) {
                $this->p++;
                $out[] = ['style', ['displaystyle' => 0, 'textstyle' => 1, 'scriptstyle' => 2, 'scriptscriptstyle' => 3][$k[1]]];
                continue;
            }
            if ($k[0] === 'cmd' && $k[1] === 'color') {
                $this->p++; $c = $this->rawGroup();
                $out[] = ['color', $c, $this->parseList($extraStops)];
                break;
            }
            if ($k[0] === 'cmd' && in_array($k[1], ['over', 'choose'], true)) {   // {a \over b}
                $this->p++;
                $den = $this->parseList($extraStops);
                $out = [$k[1] === 'over' ? ['frac', $out, $den, null, true, '.', '.'] : ['frac', $out, $den, null, false, '(', ')']];
                break;
            }
            $a = $this->parseAtom();
            if ($a !== null) $out[] = $a;
        }
        return $out;
    }

    private function parseAtom(): ?array
    {
        $base = $this->parsePrimary();
        $sup = null; $sub = null; $limits = null;
        while (true) {
            $this->skipSp();
            if ($this->isCmd('limits')) { $this->p++; $limits = true; continue; }
            if ($this->isCmd('nolimits')) { $this->p++; $limits = false; continue; }
            if ($this->isCh('^')) { $this->p++; $arg = $this->parseArg(); $sup = $sup === null ? $arg : ['group', [$sup, $arg]]; continue; }
            if ($this->isCh('_')) { $this->p++; $sub = $this->parseArg(); continue; }
            if ($this->isCh("'")) {
                $primes = [];
                while ($this->isCh("'")) { $this->p++; $primes[] = ['sym', '′', 'ord', 'main']; }
                $sup = $sup === null ? ['group', $primes] : ['group', array_merge($primes, [$sup])];
                continue;
            }
            break;
        }
        if ($sup === null && $sub === null && $limits === null) return $base;
        return ['supsub', $base ?? ['group', []], $sup, $sub, $limits];
    }

    private function parseArg(): array
    {
        $this->skipSp();
        if ($this->isCh('{')) { $this->p++; $l = $this->parseList(); $this->closeBrace(); return ['group', $l]; }
        $k = $this->peek();
        if ($k === null) { $this->errors[] = 'argumen hilang'; return ['group', []]; }
        if ($k[0] === 'ch' && in_array($k[1], ['^', '_', '}', '&'], true)) { $this->errors[] = "argumen hilang sebelum '{$k[1]}'"; return ['group', []]; }
        return $this->parsePrimary() ?? ['group', []];
    }
    private function closeBrace(): void
    {
        if ($this->isCh('}')) { $this->p++; return; }
        $this->errors[] = 'kurung } hilang';
    }

    private function symNode(string $c): array
    {
        if (preg_match('/^[a-zA-Z]$/', $c)) return ['sym', $c, 'ord', 'math'];
        if (preg_match('/^[0-9]$/', $c)) return ['sym', $c, 'ord', 'main'];
        static $cls = ['+' => 'bin', '-' => 'bin', '*' => 'bin', '=' => 'rel', '<' => 'rel', '>' => 'rel', ':' => 'rel',
            ',' => 'punct', ';' => 'punct', '(' => 'open', '[' => 'open', ')' => 'close', ']' => 'close', '!' => 'close',
            '?' => 'close', '.' => 'ord', '/' => 'ord', '|' => 'ord', '@' => 'ord', '"' => 'ord', '~' => 'ord'];
        static $rev = null;
        if ($rev === null) {
            $rev = [];
            foreach (self::SYM as $v) if (!isset($rev[$v[0]])) $rev[$v[0]] = $v;
            foreach (self::GREEK as $v) $rev[$v] = [$v, 'ord', 'math'];
            foreach (self::UGREEK as $v) $rev[$v] = [$v, 'ord', 'main'];
            $rev['−'] = ['−', 'bin']; $rev['≠'] = ['≠', 'rel']; $rev['∉'] = ['∉', 'rel'];
        }
        if ($c === '-') return ['sym', '−', 'bin', 'main'];
        if ($c === '*') return ['sym', '∗', 'bin', 'main'];
        if (isset($cls[$c])) return ['sym', $c, $cls[$c], 'main'];
        if ($c === '≠') return ['not', ['sym', '=', 'rel', 'main']];
        if ($c === '∉') return ['not', ['sym', '∈', 'rel', 'main']];
        if (in_array($c, ['ℝ', 'ℕ', 'ℤ', 'ℚ', 'ℂ', 'ℙ'], true))
            return ['font', 'bb', [['sym', ['ℝ' => 'R', 'ℕ' => 'N', 'ℤ' => 'Z', 'ℚ' => 'Q', 'ℂ' => 'C', 'ℙ' => 'P'][$c], 'ord', 'math']]];
        foreach (self::BIGOP as $v) if ($v[0] === $c) return ['op', $c, true, $v[1]];
        if (isset($rev[$c])) return ['sym', $c, $rev[$c][1], $rev[$c][2] ?? 'main'];
        return ['sym', $c, 'ord', 'main'];
    }

    private function parsePrimary(): ?array
    {
        $this->skipSp();
        $k = $this->peek();
        if ($k === null) return null;
        if ($k[0] === 'ch') {
            if ($k[1] === '^' || $k[1] === '_') return null;   // indeks tanpa dasar
            $this->p++;
            if ($k[1] === '{') { $l = $this->parseList(); $this->closeBrace(); return ['group', $l]; }
            if ($k[1] === '~') return ['space', 0.333];
            return $this->symNode($k[1]);
        }
        $this->p++;
        $c = $k[1];

        if (isset(self::GREEK[$c])) return ['sym', self::GREEK[$c], 'ord', 'math'];
        if (isset(self::UGREEK[$c])) return ['sym', self::UGREEK[$c], 'ord', 'main'];
        if (preg_match('/^var(Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)$/', $c, $m))
            return ['sym', self::UGREEK[$m[1]], 'ord', 'math'];
        if (isset(self::SYM[$c])) { $s = self::SYM[$c]; return ['sym', $s[0], $s[1], $s[2] ?? 'main']; }
        if (isset(self::BIGOP[$c])) return ['op', self::BIGOP[$c][0], true, self::BIGOP[$c][1]];
        if (isset(self::TEXTOP[$c])) {
            $name = ['argmax' => 'arg max', 'argmin' => 'arg min', 'liminf' => 'lim inf', 'limsup' => 'lim sup'][$c] ?? $c;
            return ['op', $name, false, (bool)self::TEXTOP[$c]];
        }
        if (isset(self::ACCENT[$c])) return ['accent', $c, $this->parseArg()];
        if (array_key_exists($c, self::FONTCMD)) {
            if (in_array($c, ['rm', 'bf', 'it', 'cal'], true)) return ['font', self::FONTCMD[$c], $this->parseList()];
            return ['font', self::FONTCMD[$c], [$this->parseArg()]];
        }
        if (isset(self::TEXTCMD[$c])) return $this->parseText(self::TEXTCMD[$c]);

        switch ($c) {
            case ',': case 'thinspace': return ['space', 3 / 18];
            case ':': case '>': case 'medspace': return ['space', 4 / 18];
            case ';': case 'thickspace': return ['space', 5 / 18];
            case '!': case 'negthinspace': return ['space', -3 / 18];
            case ' ': return ['space', 0.333];
            case 'quad': return ['space', 1.0];
            case 'qquad': return ['space', 2.0];
            case 'hspace': case 'kern': case 'mkern': case 'hskip': case 'mskip':
                return ['space', $this->dimen($c === 'kern' || $c === 'mkern' || $c === 'hskip' || $c === 'mskip' ? $this->rawDimen() : $this->rawGroup())];
            case 'frac': case 'dfrac': case 'tfrac': case 'cfrac':
                $n = $this->parseArg(); $d = $this->parseArg();
                return ['frac', [$n], [$d], ['frac' => null, 'dfrac' => 0, 'cfrac' => 0, 'tfrac' => 1][$c], true, '.', '.'];
            case 'binom': case 'dbinom': case 'tbinom': case 'choose':
                $n = $this->parseArg(); $d = $this->parseArg();
                return ['frac', [$n], [$d], ['binom' => null, 'dbinom' => 0, 'tbinom' => 1, 'choose' => null][$c], false, '(', ')'];
            case 'sqrt':
                $idx = $this->optArg();
                $idxNode = null;
                if ($idx !== null) { $sub = new self($this->dir); $idxNode = ['group', $sub->parse($idx)]; $this->errors = array_merge($this->errors, $sub->errors); }
                return ['sqrt', $this->parseArg(), $idxNode];
            case 'left':
                $l = $this->delimArg();
                $body = $this->parseListWithMiddle();
                if ($this->isCmd('right')) { $this->p++; $r = $this->delimArg(); }
                else { $this->errors[] = '\\left tanpa \\right'; $r = '.'; }
                return ['leftright', $l, $body, $r];
            case 'middle':
                return ['middle', $this->delimArg()];
            case 'big': case 'Big': case 'bigg': case 'Bigg':
            case 'bigl': case 'Bigl': case 'biggl': case 'Biggl':
            case 'bigr': case 'Bigr': case 'biggr': case 'Biggr':
            case 'bigm': case 'Bigm': case 'biggm': case 'Biggm':
                $size = ['big' => 1, 'Big' => 2, 'bigg' => 3, 'Bigg' => 4][preg_replace('/[lrm]$/', '', $c)];
                $cls = ['l' => 'open', 'r' => 'close', 'm' => 'rel'][substr($c, -1)] ?? 'ord';
                return ['delim', $this->delimArg(), $size, $cls];
            case 'overline': case 'underline': case 'vec': case 'overrightarrow': case 'overleftarrow':
            case 'widehat': case 'widetilde': case 'overleftrightarrow': case 'widecheck': case 'utilde':
                return ['accent', $c, $this->parseArg()];
            case 'overbrace': case 'underbrace':
                return ['brace', $c === 'overbrace' ? 'over' : 'under', $this->parseArg()];
            case 'stackrel': case 'overset': case 'underset':
                $a = $this->parseArg(); $b = $this->parseArg();
                return ['stack', $c === 'underset' ? 'under' : 'over', $a, $b, $c === 'stackrel'];
            case 'not':
                $this->skipSp();
                return ['not', $this->parsePrimary() ?? ['sym', '=', 'rel', 'main']];
            case 'ne': case 'neq': return ['not', ['sym', '=', 'rel', 'main']];
            case 'notin': return ['not', ['sym', '∈', 'rel', 'main']];
            case 'nsubseteq': return ['not', ['sym', '⊆', 'rel', 'main']];
            case 'boxed': case 'fbox':
                return ['boxed', $c === 'fbox' ? $this->parseText('Main-Regular') : $this->parseArg()];
            case 'phantom': return ['phantom', $this->parseArg(), true, true];
            case 'hphantom': return ['phantom', $this->parseArg(), true, false];
            case 'vphantom': return ['phantom', $this->parseArg(), false, true];
            case 'textcolor':
                $col = $this->rawGroup();
                return ['color', $col, [$this->parseArg()]];
            case 'operatorname': case 'operatornamewithlimits':
                $star = $this->isCh('*') ? (bool)(++$this->p) : $c === 'operatornamewithlimits';
                $name = preg_replace('/\\\\(,|;|:|!| )/', ' ', $this->rawGroup());
                return ['op', preg_replace('/[\\\\{}]/', '', $name), false, $star];
            case 'mod': return ['group', [['space', 1.0], ['op', 'mod', false, false], ['space', 0.333]]];
            case 'bmod': return ['opbin', 'mod'];
            case 'pmod':
                $a = $this->parseArg();
                return ['group', [['space', 1.0], ['sym', '(', 'open', 'main'], ['op', 'mod', false, false], ['space', 0.333], $a, ['sym', ')', 'close', 'main']]];
            case 'begin': return $this->parseEnv();
            case 'tag':
                $t = $this->rawGroup();
                return ['group', [['space', 2.0], ['textrun', [['t', '(' . $t . ')', 'Main-Regular']]]]];
            case 'limits': case 'nolimits': case 'displaylimits': case 'nonumber': case 'notag': case 'label': case 'relax':
            case 'left.': case 'right.':
                if ($c === 'label') $this->rawGroup();
                return null;
            case 'lim': return ['op', 'lim', false, true];
            case 'dagger': return ['sym', '†', 'bin', 'main'];
            case 'circledR': case 'copyright': return ['sym', '©', 'ord', 'main'];
            case 'R': case 'N': case 'Z': case 'Q': case 'C':
                return ['font', 'bb', [['sym', $c, 'ord', 'math']]];
        }
        $this->errors[] = "perintah \\$c tidak dikenal";
        return ['err', '\\' . $c];
    }

    private function parseListWithMiddle(): array
    {
        $out = [];
        while (true) {
            $out = array_merge($out, $this->parseList());
            if ($this->isCmd('middle')) { $this->p++; $out[] = ['middle', $this->delimArg()]; continue; }
            break;
        }
        return $out;
    }

    private function delimArg(): string
    {
        $this->skipSp();
        $k = $this->t[$this->p++] ?? null;
        if ($k === null) { $this->errors[] = 'pembatas hilang'; return '.'; }
        if ($k[0] === 'ch') return $k[1] === '<' ? '⟨' : ($k[1] === '>' ? '⟩' : $k[1]);
        $map = ['{' => '{', '}' => '}', 'lbrace' => '{', 'rbrace' => '}', 'langle' => '⟨', 'rangle' => '⟩', 'lfloor' => '⌊',
            'rfloor' => '⌋', 'lceil' => '⌈', 'rceil' => '⌉', 'vert' => '|', 'lvert' => '|', 'rvert' => '|', '|' => '‖',
            'Vert' => '‖', 'lVert' => '‖', 'rVert' => '‖', 'backslash' => '\\', 'lbrack' => '[', 'rbrack' => ']',
            'uparrow' => '↑', 'downarrow' => '↓', 'Uparrow' => '⇑', 'Downarrow' => '⇓', 'mid' => '|'];
        if (isset($map[$k[1]])) return $map[$k[1]];
        $this->errors[] = "pembatas \\{$k[1]} tidak dikenal";
        return '.';
    }

    private function rawDimen(): string
    {
        $this->skipSp(); $s = '';
        while (($k = $this->peek()) && $k[0] === 'ch' && preg_match('/[-0-9.a-z]/', $k[1])) { $s .= $k[1]; $this->p++; if (preg_match('/(em|ex|pt|mu|px|cm|mm|in)$/', $s)) break; }
        return $s;
    }
    private function dimen(string $s): float
    {
        if (!preg_match('/^\s*(-?[\d.]+)\s*(em|ex|pt|mu|px|cm|mm|in)?/', $s, $m)) return 0.0;
        $v = (float)$m[1];
        return $v * ['em' => 1, 'ex' => self::XH, 'pt' => 0.1, 'mu' => 1 / 18, 'px' => 0.0625, 'cm' => 2.845, 'mm' => 0.2845, 'in' => 7.227][$m[2] ?? 'em'];
    }

    /** \text{...} — spasi dipertahankan, boleh ada $...$ di dalamnya. */
    private function parseText(string $font): array
    {
        $this->skipSp();
        $segs = [];
        $push = function (string $s, string $f) use (&$segs) {
            $n = count($segs);
            if ($n && $segs[$n - 1][0] === 't' && $segs[$n - 1][2] === $f) $segs[$n - 1][1] .= $s;
            else $segs[] = ['t', $s, $f];
        };
        if (!$this->isCh('{')) {      // \text x
            $k = $this->t[$this->p++] ?? null;
            if ($k) $push($k[1], $font);
            return ['textrun', $segs];
        }
        $this->p++; $d = 1;
        while (($k = $this->t[$this->p++] ?? null) !== null) {
            if ($k[0] === 'sp') { $push(' ', $font); continue; }
            if ($k[0] === 'ch') {
                if ($k[1] === '{') { $d++; continue; }
                if ($k[1] === '}') { if (--$d === 0) return ['textrun', $segs]; continue; }
                if ($k[1] === '$') {
                    $l = $this->parseList(['$']);
                    if ($this->isCh('$')) $this->p++;
                    $segs[] = ['m', $l];
                    continue;
                }
                $push($k[1] === '~' ? ' ' : ($k[1] === '-' && $this->isCh('-') ? (++$this->p ? '–' : '') : $k[1]), $font);
                continue;
            }
            $c = $k[1];
            if (in_array($c, ['%', '$', '&', '_', '#', '{', '}'], true)) { $push($c, $font); continue; }
            if (in_array($c, [' ', ',', ';', ':', 'quad', 'qquad', '\\', 'newline'], true)) { $push($c === 'quad' ? '  ' : ($c === 'qquad' ? '    ' : ' '), $font); continue; }
            if (isset(self::TEXTCMD[$c])) {
                $inner = $this->parseText(self::TEXTCMD[$c]);
                foreach ($inner[1] as $sg) $segs[] = $sg;
                continue;
            }
            if (isset(self::GREEK[$c])) { $segs[] = ['m', [['sym', self::GREEK[$c], 'ord', 'math']]]; continue; }
            if (isset(self::SYM[$c])) { $push(self::SYM[$c][0], $font); continue; }
            $this->errors[] = "perintah \\$c di dalam \\text tidak dikenal";
        }
        $this->errors[] = 'kurung { pada \\text tidak ditutup';
        return ['textrun', $segs];
    }

    private function parseEnv(): array
    {
        $env = trim($this->rawGroup());
        $env = rtrim($env, '*') === 'align' || $env === 'align*' || $env === 'alignat' || $env === 'split' || $env === 'eqnarray' ? 'aligned' : $env;
        $env = in_array($env, ['gather', 'gather*', 'equation', 'equation*'], true) ? 'gathered' : $env;
        $spec = null;
        if ($env === 'array' || $env === 'alignedat') $spec = $this->rawGroup();
        $known = ['matrix', 'pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix', 'smallmatrix', 'cases', 'dcases', 'rcases',
            'aligned', 'gathered', 'array', 'alignedat'];
        if (!in_array($env, $known, true)) $this->errors[] = "lingkungan $env tidak dikenal (dianggap matrix)";
        $rows = []; $row = []; $hlines = [];
        while (true) {
            $this->skipSp();
            if ($this->isCmd('hline')) { $this->p++; $hlines[] = count($rows); continue; }
            $row[] = $this->parseList();
            $k = $this->peek();
            if ($k === null) { $this->errors[] = "\\end{{$env}} hilang"; break; }
            if ($k[0] === 'ch' && $k[1] === '&') { $this->p++; continue; }
            if ($k[0] === 'cmd' && ($k[1] === '\\' || $k[1] === 'cr')) { $this->p++; $this->optArg(); $rows[] = $row; $row = []; continue; }
            if ($k[0] === 'cmd' && $k[1] === 'end') { $this->p++; $this->rawGroup(); break; }
            $this->errors[] = 'tak terduga di dalam ' . $env . ': ' . $k[1];
            $this->p++;
        }
        if (count($row) > 1 || ($row && $row[0])) $rows[] = $row;
        return ['array', $env === 'alignedat' ? 'aligned' : $env, $rows, $spec, $hlines];
    }

    // ============================================================ metrik & kotak
    private function metric(string $font, string $ch): ?array
    {
        return $this->M[$font][(string)mb_ord($ch)] ?? null;
    }

    /** Kotak satu glyph. $s = pengali ukuran. */
    private function glyph(string $ch, array $fonts, float $s, ?string $color): array
    {
        foreach ($fonts as $f) {
            $m = $this->metric($f, $ch);
            if ($m !== null) {
                $italicFont = in_array($f, ['Math-Italic', 'Math-BoldItalic', 'Main-Italic', 'Main-BoldItalic'], true);
                $ic = $m[2] * $s;
                return ['w' => $m[4] * $s + ($italicFont ? $ic : 0), 'h' => $m[1] * $s, 'd' => $m[0] * $s, 'ic' => $italicFont ? $ic : 0.0,
                    'opic' => $ic, 'skew' => $m[3] * $s, 'char' => true,
                    'ops' => [['g', 0.0, 0.0, $this->dir . $f . '.ttf', $ch, $s, $color]]];
            }
        }
        // font cadangan sistem (mis. huruf beraksen dalam \text)
        if ($this->fallbackFont && $ch !== '') {
            if (!isset($this->fbCache[$ch])) {
                $b1 = imagettfbbox(72, 0, $this->fallbackFont, 'x' . $ch . 'x');
                $b0 = imagettfbbox(72, 0, $this->fallbackFont, 'xx');
                $bc = imagettfbbox(72, 0, $this->fallbackFont, $ch);
                $this->fbCache[$ch] = [max(0, $bc[1]) / 96, max(0, -$bc[7]) / 96, (($b1[2] - $b1[0]) - ($b0[2] - $b0[0])) / 96];
            }
            [$d, $h, $w] = $this->fbCache[$ch];
            return ['w' => $w * $s, 'h' => $h * $s, 'd' => $d * $s, 'ic' => 0.0, 'opic' => 0.0, 'skew' => 0.0, 'char' => true,
                'ops' => [['g', 0.0, 0.0, $this->fallbackFont, $ch, $s * 0.92, $color]]];
        }
        $this->errors[] = "karakter '$ch' tidak tersedia";
        return $this->glyph('?', ['Main-Regular'], $s, $color);
    }

    public static function box(float $w = 0, float $h = 0, float $d = 0, array $ops = []): array
    {
        return ['w' => $w, 'h' => $h, 'd' => $d, 'ops' => $ops, 'ic' => 0.0, 'opic' => 0.0, 'skew' => 0.0, 'char' => false];
    }

    public static function moveOps(array $ops, float $dx, float $dy): array
    {
        if ($dx == 0.0 && $dy == 0.0) return $ops;
        foreach ($ops as &$o) {
            if ($o[0] === 'g' || $o[0] === 'r') { $o[1] += $dx; $o[2] += $dy; }
            else { foreach ($o[1] as &$pt) { $pt[0] += $dx; $pt[1] += $dy; } unset($pt); }
        }
        return $ops;
    }

    /** Gabungkan kotak secara horizontal: $parts = [[box, kern_sebelum, geser_y], ...] */
    public static function hbox(array $parts): array
    {
        $x = 0.0; $h = 0.0; $d = 0.0; $ops = [];
        foreach ($parts as $pp) {
            [$b, $kern] = $pp; $dy = $pp[2] ?? 0.0;
            $x += $kern;
            array_push($ops, ...self::moveOps($b['ops'], $x, $dy));
            $h = max($h, $b['h'] + $dy); $d = max($d, $b['d'] - $dy);
            $x += $b['w'];
        }
        return self::box($x, $h, $d, $ops);
    }

    private static function rule(float $x, float $y, float $w, float $h, ?string $c): array { return ['r', $x, $y, $w, $h, $c]; }
    private static function stroke(array $pts, float $th, ?string $c): array { return ['s', $pts, $th, $c]; }
    private static function fill(array $pts, ?string $c): array { return ['f', $pts, $c]; }

    // ============================================================ tata letak
    private static function supStyle(int $st): int { return $st <= 1 ? 2 : 3; }
    private static function fracStyle(int $st): int { return min(3, $st + 1); }

    /** Tata letak daftar node menjadi satu kotak horizontal (dengan spasi TeX). */
    public function layout(array $list, int $style, bool $cramped = false, ?string $font = null, ?string $color = null, ?float $midNeed = null): array
    {
        $items = $this->items($list, $style, $cramped, $font, $color, $midNeed);
        return $this->hlist($items);
    }

    /** Hasilkan [kotak, kelas, gaya] per atom; font/color/style diratakan ke daftar induk. */
    private function items(array $list, int &$style, bool $cramped, ?string $font, ?string $color, ?float $midNeed): array
    {
        $out = [];
        foreach ($list as $n) {
            switch ($n[0]) {
                case 'style': $style = $n[1]; break;
                case 'font':
                    $st = $style;
                    foreach ($this->items($n[2], $st, $cramped, $n[1], $color, $midNeed) as $it) $out[] = $it;
                    break;
                case 'color':
                    $st = $style;
                    foreach ($this->items($n[2], $st, $cramped, $font, $n[1], $midNeed) as $it) $out[] = $it;
                    break;
                case 'space':
                    $out[] = [self::box($n[1] * self::MULT[$style]), 'glue', $style];
                    break;
                default:
                    [$b, $cls] = $this->node($n, $style, $cramped, $font, $color, $midNeed);
                    $out[] = [$b, $cls, $style];
            }
        }
        return $out;
    }

    private function hlist(array $items): array
    {
        // kelas bin menjadi ord bila tidak di antara dua operand
        $prev = null;
        foreach ($items as $i => $it) {
            if ($it[1] === 'glue') continue;
            if ($it[1] === 'bin' && ($prev === null || in_array($items[$prev][1], ['bin', 'op', 'rel', 'open', 'punct'], true))) $items[$i][1] = 'ord';
            if (in_array($it[1], ['rel', 'close', 'punct'], true) && $prev !== null && $items[$prev][1] === 'bin') $items[$prev][1] = 'ord';
            $prev = $i;
        }
        if ($prev !== null && $items[$prev][1] === 'bin') $items[$prev][1] = 'ord';

        $parts = []; $last = null;
        foreach ($items as $it) {
            [$b, $cls, $st] = $it;
            if ($cls === 'glue') { $parts[] = [$b, 0.0]; continue; }
            $kern = $last === null ? 0.0 : self::spacing($last, $cls, $st);
            $parts[] = [$b, $kern];
            $last = $cls;
        }
        $box = self::hbox($parts);
        if (count($items) === 1) { $box['ic'] = $items[0][0]['ic']; $box['skew'] = $items[0][0]['skew']; $box['char'] = $items[0][0]['char']; $box['opic'] = $items[0][0]['opic']; }
        return $box;
    }

    private static function spacing(string $a, string $b, int $st): float
    {
        static $T = [
            'ord' => ['op' => 1, 'bin' => 2, 'rel' => 3, 'inner' => 1],
            'op' => ['ord' => 1, 'op' => 1, 'rel' => 3, 'inner' => 1],
            'bin' => ['ord' => 2, 'op' => 2, 'open' => 2, 'inner' => 2],
            'rel' => ['ord' => 3, 'op' => 3, 'open' => 3, 'inner' => 3],
            'open' => [],
            'close' => ['op' => 1, 'bin' => 2, 'rel' => 3, 'inner' => 1],
            'punct' => ['ord' => 1, 'op' => 1, 'rel' => 1, 'open' => 1, 'close' => 1, 'punct' => 1, 'inner' => 1],
            'inner' => ['ord' => 1, 'op' => 1, 'bin' => 2, 'rel' => 3, 'open' => 1, 'punct' => 1, 'inner' => 1],
        ];
        $v = $T[$a][$b] ?? 0;
        if ($st >= 2 && $v > 1) return 0.0;   // gaya skrip: hanya spasi tipis tertentu
        if ($st >= 2 && $v === 1 && !(in_array($a, ['ord', 'op', 'close', 'inner'], true) && $b === 'op') && !($a === 'op' && $b === 'ord')) return 0.0;
        return [0, 3, 4, 5][$v] / 18 * self::MULT[$st];
    }

    private function fontsFor(string $kind, ?string $mode): array
    {
        if ($kind === 'ams') return ['AMS-Regular', 'Main-Regular'];
        if ($kind === 'math') {
            switch ($mode) {
                case 'rm': return ['Main-Regular', 'Math-Italic'];
                case 'bf': return ['Main-Bold', 'Math-BoldItalic'];
                case 'it': return ['Main-Italic', 'Math-Italic'];
                case 'bsym': return ['Math-BoldItalic', 'Main-Bold'];
                case 'bb': return ['AMS-Regular', 'Main-Bold'];
                case 'cal': return ['Caligraphic-Regular', 'Math-Italic'];
                case 'frak': return ['Fraktur-Regular', 'Math-Italic'];
                case 'scr': return ['Script-Regular', 'Caligraphic-Regular', 'Math-Italic'];
                case 'sf': return ['SansSerif-Regular', 'Math-Italic'];
                case 'tt': return ['Typewriter-Regular', 'Math-Italic'];
            }
            return ['Math-Italic', 'Main-Regular', 'Main-Italic'];
        }
        switch ($mode) {
            case 'bf': case 'bsym': return ['Main-Bold', 'Main-Regular', 'AMS-Regular'];
            case 'sf': return ['SansSerif-Regular', 'Main-Regular'];
            case 'tt': return ['Typewriter-Regular', 'Main-Regular'];
            case 'it': return ['Main-Italic', 'Main-Regular'];
            case 'frak': return ['Fraktur-Regular', 'Main-Regular'];
        }
        return ['Main-Regular', 'AMS-Regular', 'Math-Italic', 'Size1-Regular'];
    }

    /** @return array{0: array, 1: string} kotak + kelas atom */
    private function node(array $n, int $st, bool $cr, ?string $font, ?string $col, ?float $midNeed): array
    {
        $s = self::MULT[$st];
        switch ($n[0]) {
            case 'sym':
                return [$this->glyph($n[1], $this->fontsFor($n[3], $font), $s, $col), $n[2]];

            case 'group':
                $b = $this->layout($n[1], $st, $cr, $font, $col);
                return [$b, 'ord'];

            case 'err':
                $b = $this->textBox([['t', $n[1], 'Main-Regular']], $st, '#cc0000');
                return [$b, 'ord'];

            case 'textrun':
                return [$this->textBox($n[1], $st, $col, $cr), 'ord'];

            case 'op':
                return [$this->opBox($n, $st, $col), 'op'];

            case 'opbin':
                $b = $this->textBox([['t', $n[1], 'Main-Regular']], $st, $col);
                return [$b, 'bin'];

            case 'supsub':
                return $this->supsub($n, $st, $cr, $font, $col);

            case 'frac':
                return [$this->frac($n, $st, $cr, $font, $col), 'inner'];

            case 'sqrt':
                return [$this->sqrt($n, $st, $font, $col), 'ord'];

            case 'accent':
                return [$this->accent($n[1], $n[2], $st, $cr, $font, $col), 'ord'];

            case 'leftright':
                $inner = $this->layout($n[2], $st, $cr, $font, $col);
                $axis = self::AXIS * $s;
                $dist = max($inner['h'] - $axis, $inner['d'] + $axis);
                $need = max($dist * 2 * 0.901, 2 * $dist - 0.5 * $s);
                if ($this->containsMiddle($n[2])) $inner = $this->layout($n[2], $st, $cr, $font, $col, $need);
                $l = $this->delim($n[1], $need, $st, $col);
                $r = $this->delim($n[3], $need, $st, $col);
                return [self::hbox([[$l, 0.0], [$inner, 0.0], [$r, 0.0]]), 'inner'];

            case 'middle':
                if ($midNeed === null) return [self::box(0.12 * $s), 'rel'];
                return [$this->delim($n[1], $midNeed, $st, $col), 'rel'];

            case 'delim':
                $sizes = [1 => 1.2, 2 => 1.8, 3 => 2.4, 4 => 3.0];
                return [$this->delim($n[1], $sizes[$n[2]] * $s, $st, $col, true), $n[3]];

            case 'array':
                return $this->arrayBox($n, $st, $font, $col);

            case 'brace':
                return [$this->braceBox($n[1], $n[2], null, $st, $cr, $font, $col), 'ord'];

            case 'stack':
                $base = $this->layout([$n[3]], $st, $cr, $font, $col);
                $scr = $this->layout([$n[2]], self::supStyle($st), $n[1] === 'under' ? true : $cr, $font, $col);
                $W = max($base['w'], $scr['w']);
                $ops = self::moveOps($base['ops'], ($W - $base['w']) / 2, 0);
                $gap = self::BOP1 * $s;
                if ($n[1] === 'over') {
                    $y = $base['h'] + $gap + $scr['d'];
                    array_push($ops, ...self::moveOps($scr['ops'], ($W - $scr['w']) / 2, $y));
                    $b = self::box($W, $y + $scr['h'], $base['d'], $ops);
                } else {
                    $y = -($base['d'] + $gap + $scr['h']);
                    array_push($ops, ...self::moveOps($scr['ops'], ($W - $scr['w']) / 2, $y));
                    $b = self::box($W, $base['h'], -$y + $scr['d'], $ops);
                }
                $cls = $n[4] ? 'rel' : $this->classOf($n[3]);
                return [$b, $cls];

            case 'not':
                [$b, $cls] = $this->node($n[1], $st, $cr, $font, $col, null);
                $cx = $b['w'] / 2; $a = self::AXIS * $s;
                $b['ops'][] = self::stroke([[$cx - 0.17 * $s, $a - 0.36 * $s], [$cx + 0.17 * $s, $a + 0.36 * $s]], 0.045 * $s, $col);
                $b['h'] = max($b['h'], $a + 0.36 * $s); $b['d'] = max($b['d'], 0.36 * $s - $a);
                return [$b, $cls];

            case 'boxed':
                $in = $this->layout([$n[1]], $st, $cr, $font, $col);
                $pad = 0.3 * $s; $t = self::RULE * $s;
                $W = $in['w'] + 2 * $pad + 2 * $t; $top = $in['h'] + $pad + $t; $bot = $in['d'] + $pad + $t;
                $ops = self::moveOps($in['ops'], $pad + $t, 0);
                $ops[] = self::rule(0, -$bot, $W, $t, $col);
                $ops[] = self::rule(0, $top - $t, $W, $t, $col);
                $ops[] = self::rule(0, -$bot, $t, $top + $bot, $col);
                $ops[] = self::rule($W - $t, -$bot, $t, $top + $bot, $col);
                return [self::box($W, $top, $bot, $ops), 'ord'];

            case 'phantom':
                $in = $this->layout([$n[1]], $st, $cr, $font, $col);
                return [self::box($n[2] ? $in['w'] : 0, $n[3] ? $in['h'] : 0, $n[3] ? $in['d'] : 0), 'ord'];
        }
        return [self::box(), 'ord'];
    }

    private function classOf(array $n): string
    {
        if ($n[0] === 'sym') return $n[2];
        if ($n[0] === 'group' && count($n[1]) === 1) return $this->classOf($n[1][0]);
        if ($n[0] === 'op') return 'op';
        return 'ord';
    }
    private function containsMiddle(array $list): bool
    {
        foreach ($list as $n) if ($n[0] === 'middle') return true;
        return false;
    }

    private function textBox(array $segs, int $st, ?string $col, bool $cr = false): array
    {
        $s = self::MULT[$st]; $parts = [];
        foreach ($segs as $sg) {
            if ($sg[0] === 'm') { $parts[] = [$this->layout($sg[1], $st, $cr, null, $col), 0.0]; continue; }
            foreach (preg_split('//u', $sg[1], -1, PREG_SPLIT_NO_EMPTY) as $ch) {
                if ($ch === ' ') { $parts[] = [self::box(0.333 * $s), 0.0]; continue; }
                $fonts = [$sg[2], 'Main-Regular', 'AMS-Regular'];
                $g = $this->glyph($ch, $fonts, $s, $col);
                $g['w'] -= $g['ic'];   // tidak ada koreksi italik di dalam teks
                $parts[] = [$g, 0.0];
            }
        }
        return self::hbox($parts);
    }

    private function opBox(array $n, int $st, ?string $col): array
    {
        $s = self::MULT[$st];
        if ($n[2]) {   // simbol besar
            $f = $st === 0 ? 'Size2-Regular' : 'Size1-Regular';
            $m = $this->metric($f, $n[1]);
            if ($m === null) return $this->glyph($n[1], ['Main-Regular'], $s, $col);
            $h = $m[1] * $s; $d = $m[0] * $s;
            $dy = self::AXIS * $s - ($h - $d) / 2;
            $b = self::box($m[4] * $s, $h + $dy, $d - $dy, [['g', 0.0, $dy, $this->dir . $f . '.ttf', $n[1], $s, $col]]);
            $b['opic'] = $m[2] * $s;
            $b['isop'] = true;
            return $b;
        }
        $b = $this->textBox([['t', $n[1], 'Main-Regular']], $st, $col);
        $b['isop'] = true;
        return $b;
    }

    private function supsub(array $n, int $st, bool $cr, ?string $font, ?string $col): array
    {
        [, $baseNode, $supN, $subN, $limits] = $n;
        $s = self::MULT[$st];

        // \overbrace{..}^{label}, \underbrace{..}_{label}
        if ($baseNode[0] === 'brace') {
            $lab = $baseNode[1] === 'over' ? $supN : $subN;
            $b = $this->braceBox($baseNode[1], $baseNode[2], $lab, $st, $cr, $font, $col);
            $other = $baseNode[1] === 'over' ? $subN : $supN;
            if ($other === null) return [$b, 'ord'];
            $n = ['supsub', ['group', []], $baseNode[1] === 'over' ? null : $supN, $baseNode[1] === 'over' ? $subN : null, null];
            [$sb] = $this->supsubWithBase($b, false, false, $n[2], $n[3], $st, $cr, $font, $col);
            return [$sb, 'ord'];
        }

        [$base, $cls] = $this->node($baseNode, $st, $cr, $font, $col, null);
        $isOp = $baseNode[0] === 'op' || ($base['isop'] ?? false);
        if ($isOp) $cls = 'op';
        $useLimits = $isOp && ($limits ?? ($baseNode[0] === 'op' && $baseNode[3] && $st === 0));
        if ($useLimits) return [$this->limitsBox($base, $supN, $subN, $st, $cr, $font, $col), 'op'];
        return $this->supsubWithBase($base, $isOp, $baseNode[0] === 'sym' || ($base['char'] ?? false), $supN, $subN, $st, $cr, $font, $col, $cls);
    }

    private function supsubWithBase(array $base, bool $isOp, bool $isChar, ?array $supN, ?array $subN, int $st, bool $cr, ?string $font, ?string $col, string $cls = 'ord'): array
    {
        $s = self::MULT[$st];
        $sst = self::supStyle($st); $ss = self::MULT[$sst];
        $sup = $supN ? $this->layout([$supN], $sst, $cr, $font, $col) : null;
        $sub = $subN ? $this->layout([$subN], $sst, true, $font, $col) : null;

        $u = $isChar ? 0.0 : $base['h'] - self::SUPDROP * $ss;
        $v = $isChar ? 0.0 : $base['d'] + self::SUBDROP * $ss;
        if ($sup) {
            $p = $st === 0 ? self::SUP1 : ($cr ? self::SUP3 : self::SUP2);
            $u = max($u, $p * $s, $sup['d'] + 0.25 * self::XH * $s);
        }
        if ($sub && !$sup) {
            $v = max($v, self::SUB1 * $s, $sub['h'] - 0.8 * self::XH * $s);
        } elseif ($sub && $sup) {
            $v = max($v, self::SUB2 * $s);
            $gap = ($u - $sup['d']) - ($sub['h'] - $v);
            if ($gap < 4 * self::RULE * $s) {
                $v += 4 * self::RULE * $s - $gap;
                $psi = 0.8 * self::XH * $s - ($u - $sup['d']);
                if ($psi > 0) { $u += $psi; $v -= $psi; }
            }
        }
        $ops = $base['ops'];
        $W = $base['w']; $h = $base['h']; $d = $base['d'];
        $supX = $isOp ? $base['w'] + $base['opic'] : $base['w'];
        $subX = $isOp ? $base['w'] : $base['w'] - $base['ic'];
        $end = $W;
        if ($sup) { array_push($ops, ...self::moveOps($sup['ops'], $supX, $u)); $h = max($h, $u + $sup['h']); $end = max($end, $supX + $sup['w']); }
        if ($sub) { array_push($ops, ...self::moveOps($sub['ops'], $subX, -$v)); $d = max($d, $v + $sub['d']); $end = max($end, $subX + $sub['w']); }
        return [self::box($end + 0.05 * $s, $h, $d, $ops), $cls];
    }

    private function limitsBox(array $base, ?array $supN, ?array $subN, int $st, bool $cr, ?string $font, ?string $col): array
    {
        $s = self::MULT[$st];
        $sst = self::supStyle($st);
        $sup = $supN ? $this->layout([$supN], $sst, $cr, $font, $col) : null;
        $sub = $subN ? $this->layout([$subN], $sst, true, $font, $col) : null;
        $W = max($base['w'], $sup['w'] ?? 0, $sub['w'] ?? 0);
        $ops = self::moveOps($base['ops'], ($W - $base['w']) / 2, 0);
        $h = $base['h']; $d = $base['d'];
        $slant = $base['opic'] / 2;
        if ($sup) {
            $y = $base['h'] + max(self::BOP1 * $s, self::BOP3 * $s - $sup['d']) + $sup['d'];
            array_push($ops, ...self::moveOps($sup['ops'], ($W - $sup['w']) / 2 + $slant, $y));
            $h = $y + $sup['h'] + self::BOP5 * $s;
        }
        if ($sub) {
            $y = $base['d'] + max(self::BOP2 * $s, self::BOP4 * $s - $sub['h']) + $sub['h'];
            array_push($ops, ...self::moveOps($sub['ops'], ($W - $sub['w']) / 2 - $slant, -$y));
            $d = $y + $sub['d'] + self::BOP5 * $s;
        }
        return self::box($W, $h, $d, $ops);
    }

    private function frac(array $n, int $st, bool $cr, ?string $font, ?string $col): array
    {
        [, $num, $den, $force, $hasRule, $ld, $rd] = $n;
        if ($force !== null) $st = $force;
        $s = self::MULT[$st];
        $ns = self::fracStyle($st);
        $nb = $this->layout($num, $ns, $cr, $font, $col);
        $db = $this->layout($den, $ns, true, $font, $col);
        $t = $hasRule ? self::RULE * $s : 0.0;
        $axis = self::AXIS * $s;
        if ($st === 0) { $u = self::NUM1 * $s; $v = self::DENOM1 * $s; $clr = 3 * self::RULE * $s; }
        else { $u = ($hasRule ? self::NUM2 : self::NUM3) * $s; $v = self::DENOM2 * $s; $clr = self::RULE * $s; }
        if ($hasRule) {
            $g1 = ($u - $nb['d']) - ($axis + $t / 2); if ($g1 < $clr) $u += $clr - $g1;
            $g2 = ($axis - $t / 2) - ($db['h'] - $v); if ($g2 < $clr) $v += $clr - $g2;
        } else {
            $clr = ($st === 0 ? 7 : 3) * self::RULE * $s;
            $phi = ($u - $nb['d']) - ($db['h'] - $v);
            if ($phi < $clr) { $u += ($clr - $phi) / 2; $v += ($clr - $phi) / 2; }
        }
        $pad = 0.12 * $s;
        $W = max($nb['w'], $db['w']) + 2 * $pad;
        $ops = self::moveOps($nb['ops'], ($W - $nb['w']) / 2, $u);
        array_push($ops, ...self::moveOps($db['ops'], ($W - $db['w']) / 2, -$v));
        if ($hasRule) $ops[] = self::rule($pad * 0.5, $axis - $t / 2, $W - $pad, $t, $col);
        $b = self::box($W, $u + $nb['h'], $v + $db['d'], $ops);
        if ($ld !== '.' || $rd !== '.') {
            $need = ($st === 0 ? self::DELIM1 : self::DELIM2) * $s;
            $b = self::hbox([[$this->delim($ld, $need, $st, $col), 0.0], [$b, 0.0], [$this->delim($rd, $need, $st, $col), 0.0]]);
        }
        return $b;
    }

    private function sqrt(array $n, int $st, ?string $font, ?string $col): array
    {
        $s = self::MULT[$st];
        $body = $this->layout([$n[1]], $st, true, $font, $col);
        $t = self::RULE * $s;
        $phi = $st === 0 ? self::XH * $s : $t;
        $clr = $t + $phi / 4;
        $bh = max($body['h'], 0.6 * $s); $bd = max($body['d'], 0.0);
        $top = $bh + $clr + $t;            // tepi atas garis atas
        $bot = -($bd + 0.13 * $s);         // ujung bawah tanda akar
        $Ht = $top - $bot;
        $tick = min(0.55 * $s, $Ht * 0.5);
        $x0 = 0.05 * $s;
        $xa = $x0 + 0.1 * $s;              // puncak kait kecil
        $xb = $x0 + 0.33 * $s;             // dasar
        $xc = $xb + min(0.33 * $s, 0.15 * $s + 0.06 * $Ht); // naik ke atas
        $ops = [];
        $ops[] = self::stroke([[$x0, $bot + $tick * 0.8], [$xa, $bot + $tick]], 0.045 * $s, $col);
        $ops[] = self::fill([[$xa - 0.01 * $s, $bot + $tick + 0.03 * $s], [$xa + 0.05 * $s, $bot + $tick + 0.03 * $s], [$xb + 0.03 * $s, $bot], [$xb - 0.04 * $s, $bot]], $col);
        $ops[] = self::stroke([[$xb, $bot], [$xc, $top - $t / 2]], 0.045 * $s, $col);
        $ops[] = self::rule($xc - 0.01 * $s, $top - $t, $body['w'] + 0.1 * $s + 0.01 * $s, $t, $col);
        array_push($ops, ...self::moveOps($body['ops'], $xc + 0.05 * $s, 0));
        $W = $xc + $body['w'] + 0.1 * $s;
        $b = self::box($W + 0.05 * $s, $top + $t, -$bot, $ops);
        if ($n[2] !== null) {
            $ix = $this->layout([$n[2]], 3, false, $font, $col);
            $iy = $bot + 0.6 * $Ht - ($bot + 0.6 * $Ht > $top - $ix['h'] ? 0 : 0);
            $shift = max(0.0, $ix['w'] - ($xa + 0.05 * $s) + 0.05 * $s);
            $ops2 = self::moveOps($b['ops'], $shift, 0);
            array_push($ops2, ...self::moveOps($ix['ops'], max(0.0, $xa + 0.05 * $s - $ix['w']), $iy - 0.0));
            $b = self::box($b['w'] + $shift, max($b['h'], $iy + $ix['h']), $b['d'], $ops2);
        }
        return $b;
    }

    private function accent(string $kind, array $arg, int $st, bool $cr, ?string $font, ?string $col): array
    {
        $s = self::MULT[$st];
        $body = $this->layout([$arg], $st, true, $font, $col);
        $t = self::RULE * $s;
        $bw = $body['w'] - $body['ic'];
        $ops = $body['ops'];
        $h = $body['h']; $d = $body['d'];
        switch ($kind) {
            case 'overline':
                $y = $body['h'] + 3 * $t;
                $ops[] = self::rule(0, $y, $body['w'], $t, $col);
                return self::box($body['w'], $y + 2 * $t, $d, $ops);
            case 'underline':
                $y = -($body['d'] + 3 * $t);
                $ops[] = self::rule(0, $y - $t, $body['w'], $t, $col);
                return self::box($body['w'], $h, -$y + 2 * $t, $ops);
            case 'vec': case 'overrightarrow': case 'overleftarrow': case 'overleftrightarrow':
                $short = $kind === 'vec';
                $aw = $short ? max(0.45 * $s, min($bw, 0.5 * $s)) : $body['w'];
                $cx = $short ? $bw / 2 + $body['skew'] : $body['w'] / 2;
                $y = max($body['h'], self::XH * $s) + 0.16 * $s;
                $x1 = $cx - $aw / 2; $x2 = $cx + $aw / 2; $hd = 0.13 * $s;
                $ops[] = self::stroke([[$x1, $y], [$x2, $y]], 0.04 * $s, $col);
                if ($kind !== 'overleftarrow') $ops[] = self::stroke([[$x2 - $hd, $y + $hd * 0.8], [$x2, $y], [$x2 - $hd, $y - $hd * 0.8]], 0.04 * $s, $col);
                if ($kind === 'overleftarrow' || $kind === 'overleftrightarrow') $ops[] = self::stroke([[$x1 + $hd, $y + $hd * 0.8], [$x1, $y], [$x1 + $hd, $y - $hd * 0.8]], 0.04 * $s, $col);
                return self::box(max($body['w'], $x2 + 0.03 * $s), $y + $hd, $d, $ops);
            case 'widehat': case 'widecheck':
                $y = max($body['h'], self::XH * $s) + 0.1 * $s; $hh = min(0.3 * $s, 0.08 * $s + 0.05 * $body['w']);
                $pts = $kind === 'widehat' ? [[0.02 * $s, $y], [$body['w'] / 2, $y + $hh], [$body['w'] - 0.02 * $s, $y]]
                                           : [[0.02 * $s, $y + $hh], [$body['w'] / 2, $y], [$body['w'] - 0.02 * $s, $y + $hh]];
                $ops[] = self::stroke($pts, 0.04 * $s, $col);
                return self::box($body['w'], $y + $hh + 0.04 * $s, $d, $ops);
            case 'widetilde': case 'utilde':
                $under = $kind === 'utilde';
                $y = $under ? -($body['d'] + 0.2 * $s) : max($body['h'], self::XH * $s) + 0.14 * $s;
                $amp = 0.06 * $s; $pts = [];
                for ($i = 0; $i <= 24; $i++) { $u = $i / 24; $pts[] = [0.02 * $s + $u * ($body['w'] - 0.04 * $s), $y + $amp * sin($u * 2 * M_PI + M_PI)]; }
                $ops[] = self::stroke($pts, 0.04 * $s, $col);
                return $under ? self::box($body['w'], $h, -$y + $amp + 0.04 * $s, $ops) : self::box($body['w'], $y + $amp + 0.04 * $s, $d, $ops);
        }
        // aksen glyph: \hat \bar \dot \ddot \tilde ...
        $ch = self::ACCENT[$kind];
        $acc = $this->glyph($ch, ['Main-Regular'], $s, $col);
        $y = $body['h'] - self::XH * $s;
        if ($y < 0) $y = 0.0;
        $x = ($bw - $acc['w']) / 2 + ($body['char'] ? $body['skew'] : 0);
        array_push($ops, ...self::moveOps($acc['ops'], $x, $y));
        $b = self::box(max($body['w'], $x + $acc['w']), max($h, $y + $acc['h']), $d, $ops);
        $b['ic'] = $body['ic']; $b['char'] = $body['char'];
        return $b;
    }

    private function braceBox(string $dir, array $arg, ?array $labelN, int $st, bool $cr, ?string $font, ?string $col): array
    {
        $s = self::MULT[$st];
        $body = $this->layout([$arg], $st, $cr, $font, $col);
        $W = $body['w']; $bh = 0.22 * $s; $gap = 0.1 * $s;
        $ops = $body['ops'];
        $y0 = $dir === 'over' ? $body['h'] + $gap : -($body['d'] + $gap);
        $sg = $dir === 'over' ? 1 : -1;
        // kurung kurawal mendatar dari kurva Bezier
        $pts = [];
        $seg = function ($p0, $p1, $p2, $p3) use (&$pts) {
            for ($i = 0; $i <= 10; $i++) { $t = $i / 10; $a = (1 - $t) ** 3; $b = 3 * (1 - $t) ** 2 * $t; $c = 3 * (1 - $t) * $t ** 2; $d = $t ** 3;
                $pts[] = [$a * $p0[0] + $b * $p1[0] + $c * $p2[0] + $d * $p3[0], $a * $p0[1] + $b * $p1[1] + $c * $p2[1] + $d * $p3[1]]; }
        };
        $m = $W / 2; $q = min(0.25 * $s, $W / 4);
        $seg([0, $y0], [0, $y0 + $sg * $bh * 0.6], [$q * 0.3, $y0 + $sg * $bh * 0.5], [$q, $y0 + $sg * $bh * 0.5]);
        $seg([$q, $y0 + $sg * $bh * 0.5], [$m - $q, $y0 + $sg * $bh * 0.5], [$m - $q * 0.2, $y0 + $sg * $bh * 0.5], [$m, $y0 + $sg * $bh]);
        $seg([$m, $y0 + $sg * $bh], [$m + $q * 0.2, $y0 + $sg * $bh * 0.5], [$W - $q, $y0 + $sg * $bh * 0.5], [$W - $q, $y0 + $sg * $bh * 0.5]);
        $seg([$W - $q, $y0 + $sg * $bh * 0.5], [$W - $q * 0.3, $y0 + $sg * $bh * 0.5], [$W, $y0 + $sg * $bh * 0.6], [$W, $y0]);
        $ops[] = self::stroke($pts, 0.05 * $s, $col);
        $h = $body['h']; $d = $body['d'];
        if ($dir === 'over') $h = $y0 + $bh; else $d = -$y0 + $bh;
        $outW = $W;
        if ($labelN !== null) {
            $lab = $this->layout([$labelN], self::supStyle($st), $dir === 'under', $font, $col);
            $lx = ($W - $lab['w']) / 2;
            if ($dir === 'over') { $ly = $h + 0.1 * $s + $lab['d']; array_push($ops, ...self::moveOps($lab['ops'], $lx, $ly)); $h = $ly + $lab['h']; }
            else { $ly = -($d + 0.1 * $s + $lab['h']); array_push($ops, ...self::moveOps($lab['ops'], $lx, $ly)); $d = -$ly + $lab['d']; }
            if ($lx < 0) { $ops = self::moveOps($ops, -$lx, 0); $outW = $lab['w']; }
        }
        return self::box($outW, $h, $d, $ops);
    }

    // ------------------------------------------------------------ pembatas
    private function delim(string $c, float $need, int $st, ?string $col, bool $exact = false): array
    {
        $s = self::MULT[$st];
        if ($c === '.') return self::box(0.12 * $s);
        $c = ['|' => '∣', '‖' => '∥', '<' => '⟨', '>' => '⟩'][$c] ?? $c;
        $axis = self::AXIS * $s;
        $fonts = ['Main-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'];
        $alts = [$c];
        if ($c === '∣') $alts = ['∣', '|'];
        if ($c === '∥') $alts = ['∥', '‖'];
        $vertical = in_array($c, ['∣', '∥'], true);
        foreach ($fonts as $i => $f) {
            if ($vertical && $i > 1) break;            // garis tegak: pakai garis gambar untuk ukuran besar
            foreach ($alts as $a) {
                $m = $this->metric($f, $a);
                if ($m === null) continue;
                $tot = ($m[0] + $m[1]) * $s;
                if ($tot >= $need - 0.01 || ($exact && $i === count($fonts) - 1)) {
                    if ($exact && $tot < $need - 0.01) continue;
                    $h = $m[1] * $s; $d = $m[0] * $s;
                    $dy = $axis - ($h - $d) / 2;
                    return self::box($m[4] * $s, $h + $dy, $d - $dy, [['g', 0.0, $dy, $this->dir . $f . '.ttf', $a, $s, $col]]);
                }
            }
        }
        return $this->bigDelim($c, $need, $s, $col);
    }

    /** Pembatas yang bisa memanjang tanpa batas: disusun dari potongan Size4 atau digambar. */
    private function bigDelim(string $c, float $need, float $s, ?string $col): array
    {
        $axis = self::AXIS * $s;
        $top = $axis + $need / 2; $bot = $axis - $need / 2;
        $pieces = ['(' => ['⎛', '⎜', '⎝', null], ')' => ['⎞', '⎟', '⎠', null], '[' => ['⎡', '⎢', '⎣', null], ']' => ['⎤', '⎥', '⎦', null],
            '{' => ['⎧', '⎪', '⎩', '⎨'], '}' => ['⎫', '⎪', '⎭', '⎬'], '⌊' => ['⎢', '⎢', '⎣', null], '⌋' => ['⎥', '⎥', '⎦', null],
            '⌈' => ['⎡', '⎢', '⎢', null], '⌉' => ['⎤', '⎥', '⎥', null]];
        $f = 'Size4-Regular'; $file = $this->dir . $f . '.ttf';
        if (isset($pieces[$c])) {
            [$tp, $rp, $bp, $mp] = $pieces[$c];
            $mt = $this->metric($f, $tp); $mr = $this->metric($f, $rp); $mb = $this->metric($f, $bp); $mm = $mp ? $this->metric($f, $mp) : null;
            if ($mt && $mr && $mb) {
                $w = max($mt[4], $mb[4], $mr[4]) * $s;
                $ops = [];
                $ht = ($mt[0] + $mt[1]) * $s; $hb = ($mb[0] + $mb[1]) * $s; $hr = ($mr[0] + $mr[1]) * $s;
                $hm = $mm ? ($mm[0] + $mm[1]) * $s : 0;
                $need = max($need, $ht + $hb + $hm);
                $top = $axis + $need / 2; $bot = $axis - $need / 2;
                $ops[] = ['g', 0.0, $top - $mt[1] * $s, $file, $tp, $s, $col];
                $ops[] = ['g', 0.0, $bot + $mb[0] * $s, $file, $bp, $s, $col];
                $fillRep = function (float $y1, float $y2) use (&$ops, $mr, $hr, $s, $file, $rp, $col) {
                    // ulangi potongan tengah dari y1 (atas) ke y2 (bawah), saling tumpang tindih sedikit
                    for ($y = $y1; $y > $y2 + 0.001; $y -= $hr * 0.9) {
                        $yy = max($y - $hr, $y2);
                        $ops[] = ['g', 0.0, $yy + $mr[0] * $s, $file, $rp, $s, $col];
                    }
                };
                if ($mm) {
                    $ops[] = ['g', 0.0, $axis - ($mm[1] - $mm[0]) * $s / 2, $file, $mp, $s, $col];
                    $fillRep($top - $ht + 0.01, $axis + $hm / 2 - 0.01);
                    $fillRep($axis - $hm / 2 + 0.01, $bot + $hb - 0.01);
                } else {
                    $fillRep($top - $ht + 0.01, $bot + $hb - 0.01);
                }
                return self::box($w, $top, -$bot, $ops);
            }
        }
        // digambar: garis tegak, sudut, garis miring
        $t = 0.05 * $s; $ops = [];
        switch ($c) {
            case '∣': $w = 0.28 * $s; $ops[] = self::rule(($w - $t) / 2, $bot, $t, $need, $col); break;
            case '∥': $w = 0.5 * $s; $ops[] = self::rule(0.12 * $s, $bot, $t, $need, $col); $ops[] = self::rule(0.12 * $s + 0.2 * $s, $bot, $t, $need, $col); break;
            case '⟨': $w = 0.45 * $s; $ops[] = self::stroke([[$w - 0.08 * $s, $top], [0.08 * $s, $axis], [$w - 0.08 * $s, $bot]], $t, $col); break;
            case '⟩': $w = 0.45 * $s; $ops[] = self::stroke([[0.08 * $s, $top], [$w - 0.08 * $s, $axis], [0.08 * $s, $bot]], $t, $col); break;
            case '/': $w = 0.3 * $s + $need * 0.25; $ops[] = self::stroke([[0.05 * $s, $bot], [$w - 0.05 * $s, $top]], $t, $col); break;
            case '\\': $w = 0.3 * $s + $need * 0.25; $ops[] = self::stroke([[0.05 * $s, $top], [$w - 0.05 * $s, $bot]], $t, $col); break;
            default: $w = 0.4 * $s; $ops[] = self::rule(0.15 * $s, $bot, $t, $need, $col);
        }
        return self::box($w, $top, -$bot, $ops);
    }

    // ------------------------------------------------------------ matriks
    private function arrayBox(array $n, int $st, ?string $font, ?string $col): array
    {
        [, $env, $rows, $spec, $hlines] = $n;
        $s = self::MULT[$st];
        $delims = ['pmatrix' => ['(', ')'], 'bmatrix' => ['[', ']'], 'Bmatrix' => ['{', '}'], 'vmatrix' => ['|', '|'],
            'Vmatrix' => ['‖', '‖'], 'cases' => ['{', '.'], 'dcases' => ['{', '.'], 'rcases' => ['.', '}']][$env] ?? ['.', '.'];
        $cellSt = in_array($env, ['aligned', 'gathered', 'dcases'], true) ? $st : ($env === 'smallmatrix' ? 2 : max($st, 1));
        $cs = self::MULT[$cellSt];
        $ncol = max(1, ...array_map('count', $rows ?: [[]]));
        // perataan kolom
        $align = []; $vlines = [];
        if ($env === 'array' && $spec !== null) {
            $ci = 0;
            foreach (str_split(preg_replace('/[^lcr|]/', '', $spec)) as $ch) {
                if ($ch === '|') { $vlines[] = $ci; continue; }
                $align[$ci++] = $ch;
            }
        }
        for ($j = 0; $j < $ncol; $j++) {
            if (isset($align[$j])) continue;
            if ($env === 'aligned') $align[$j] = $j % 2 === 0 ? 'r' : 'l';
            elseif (in_array($env, ['cases', 'dcases', 'rcases'], true)) $align[$j] = 'l';
            else $align[$j] = 'c';
        }
        // jarak kolom
        $colsep = function (int $j) use ($env, $s, $cs): float {
            if ($env === 'aligned') return $j % 2 === 0 ? 0.0 : 2.0 * $s;
            if ($env === 'smallmatrix') return 0.5 * $s;
            return 1.0 * $s;
        };
        $stretch = in_array($env, ['cases', 'dcases', 'rcases'], true) ? 1.2 : 1.0;
        $skip = 1.2 * $stretch * $cs;
        $jot = in_array($env, ['aligned', 'gathered'], true) ? 0.3 * $s : 0.0;
        $cells = []; $colW = array_fill(0, $ncol, 0.0); $rowH = []; $rowD = [];
        foreach ($rows as $i => $row) {
            $rowH[$i] = 0.7 * $skip; $rowD[$i] = 0.3 * $skip;
            for ($j = 0; $j < $ncol; $j++) {
                $list = $row[$j] ?? [];
                // kolom kiri pada aligned diawali {} agar spasi relasi tetap ada
                if ($env === 'aligned' && $j % 2 === 1) array_unshift($list, ['group', []]);
                $stc = $cellSt;
                $b = $this->layout($list, $stc, false, $font, $col);
                $cells[$i][$j] = $b;
                $colW[$j] = max($colW[$j], $b['w']);
                $rowH[$i] = max($rowH[$i], $b['h']); $rowD[$i] = max($rowD[$i], $b['d']);
            }
        }
        $nrow = count($rows);
        $total = 0.0;
        for ($i = 0; $i < $nrow; $i++) $total += $rowH[$i] + $rowD[$i] + ($i ? $jot : 0);
        $top = self::AXIS * $s + $total / 2;
        $xs = []; $x = 0.0;
        for ($j = 0; $j < $ncol; $j++) { $xs[$j] = $x; $x += $colW[$j] + ($j < $ncol - 1 ? $colsep($j) : 0); }
        $W = $x;
        $ops = []; $y = $top; $rowTops = [];
        for ($i = 0; $i < $nrow; $i++) {
            if ($i) $y -= $jot;
            $rowTops[$i] = $y;
            $base = $y - $rowH[$i];
            for ($j = 0; $j < $ncol; $j++) {
                $b = $cells[$i][$j];
                $dx = $align[$j] === 'l' ? 0 : ($align[$j] === 'r' ? $colW[$j] - $b['w'] : ($colW[$j] - $b['w']) / 2);
                array_push($ops, ...self::moveOps($b['ops'], $xs[$j] + $dx, $base));
            }
            $y = $base - $rowD[$i];
        }
        $rowTops[$nrow] = $y;
        $t = self::RULE * $s;
        foreach ($hlines as $hi) { $yy = $rowTops[min($hi, $nrow)] ?? $y; $ops[] = self::rule(0, $yy - $t / 2, $W, $t, $col); }
        foreach ($vlines as $vi) {
            $vx = $vi === 0 ? -0.5 * $s : ($vi >= $ncol ? $W + 0.5 * $s : $xs[$vi] - $colsep($vi - 1) / 2);
            $ops[] = self::rule($vx - $t / 2, $y, $t, $top - $y, $col);
        }
        $pad = ($env === 'array' || in_array($env, ['pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix'], true)) ? 0.2 * $s : 0.0;
        if ($vlines && (in_array(0, $vlines, true) || max($vlines) >= $ncol)) $pad = max($pad, 0.6 * $s);
        $b = self::box($W + 2 * $pad, $top, -$y, self::moveOps($ops, $pad, 0));
        if ($delims[0] === '.' && $delims[1] === '.') return [$b, 'ord'];
        $need = $total + 0.1 * $s;
        $l = $this->delim($delims[0], $need, $st, $col);
        $r = $this->delim($delims[1], $need, $st, $col);
        $gapL = $delims[0] === '{' ? 0.15 * $s : 0.0;
        return [self::hbox([[$l, 0.0], [$b, $gapL], [$r, 0.0]]), 'inner'];
    }

    // ============================================================ gambar
    public function render(array $box, array $opt)
    {
        $size = $opt['size']; $pad = $opt['pad'];
        $fw = $box['w'] * $size; $fh = ($box['h'] + $box['d']) * $size;
        $W = $opt['w'] ?? (int)ceil($fw + 2 * $pad);
        $H = $opt['h'] ?? (int)ceil($fh + 2 * $pad);
        $W = max(1, min(4000, $W)); $H = max(1, min(4000, $H));
        $k = 1.0;
        if ($opt['w'] !== null || $opt['h'] !== null) {
            $kw = $fw > 0 ? ($W - 2 * $pad) / $fw : 1; $kh = $fh > 0 ? ($H - 2 * $pad) / $fh : 1;
            $k = min($kw, $kh);
            if (!$opt['fit']) $k = min(1.0, $k);
            $k = max(0.05, $k);
        }
        $SS = $W * $H <= 600000 ? 3 : ($W * $H <= 2000000 ? 2 : 1);
        $em = $size * $k * $SS;
        $ox = (($W - $fw * $k) / 2) * $SS;
        if ($opt['w'] === null) $ox = $pad * $SS;
        $oy = (($H - $fh * $k) / 2 + $box['h'] * $size * $k) * $SS;   // garis dasar
        if ($opt['h'] === null) $oy = ($pad + $box['h'] * $size) * $SS;

        $im = imagecreatetruecolor($W * $SS, $H * $SS);
        imagealphablending($im, false);
        $bg = $opt['bg'];
        imagefilledrectangle($im, 0, 0, $W * $SS, $H * $SS, $bg === null ? imagecolorallocatealpha($im, 255, 255, 255, 127) : imagecolorallocate($im, ...$bg));
        imagealphablending($im, true);

        $cache = [];
        $C = function (?string $c) use ($im, &$cache, $opt) {
            $key = $c ?? '';
            if (!isset($cache[$key])) $cache[$key] = imagecolorallocate($im, ...($c === null ? $opt['color'] : parseColor($c, $opt['color'])));
            return $cache[$key];
        };
        $X = function (float $x) use ($ox, $em): float { return $ox + $x * $em; };
        $Y = function (float $y) use ($oy, $em): float { return $oy - $y * $em; };

        foreach ($box['ops'] as $o) {
            switch ($o[0]) {
                case 'g':
                    imagettftext($im, $o[5] * $em * 0.75, 0, (int)round($X($o[1])), (int)round($Y($o[2])), $C($o[6]), $o[3], $o[4]);
                    break;
                case 'r':
                    $x1 = $X($o[1]); $x2 = $X($o[1] + $o[3]); $y1 = $Y($o[2] + $o[4]); $y2 = $Y($o[2]);
                    if ($y2 - $y1 < 1) $y2 = $y1 + 1;
                    if ($x2 - $x1 < 1) $x2 = $x1 + 1;
                    imagefilledrectangle($im, (int)round($x1), (int)round($y1), (int)round($x2) - 1, (int)round($y2) - 1, $C($o[5]));
                    break;
                case 'f':
                    $pts = [];
                    foreach ($o[1] as $p) { $pts[] = (int)round($X($p[0])); $pts[] = (int)round($Y($p[1])); }
                    if (count($pts) >= 6) imagefilledpolygon($im, ...polyArgs($pts, $C($o[2])));
                    break;
                case 's':
                    $th = max(1.0, $o[2] * $em); $c = $C($o[3]);
                    $prev = null;
                    foreach ($o[1] as $p) {
                        $q = [$X($p[0]), $Y($p[1])];
                        if ($prev) {
                            $dx = $q[0] - $prev[0]; $dy = $q[1] - $prev[1]; $len = hypot($dx, $dy);
                            if ($len > 0) {
                                $nx = -$dy / $len * $th / 2; $ny = $dx / $len * $th / 2;
                                imagefilledpolygon($im, ...polyArgs([(int)round($prev[0] + $nx), (int)round($prev[1] + $ny), (int)round($q[0] + $nx), (int)round($q[1] + $ny),
                                    (int)round($q[0] - $nx), (int)round($q[1] - $ny), (int)round($prev[0] - $nx), (int)round($prev[1] - $ny)], $c));
                            }
                        }
                        if ($th > 2) imagefilledellipse($im, (int)round($q[0]), (int)round($q[1]), (int)round($th), (int)round($th), $c);
                        $prev = $q;
                    }
                    break;
            }
        }

        if ($SS > 1) {
            $out = imagecreatetruecolor($W, $H);
            imagealphablending($out, false);
            imagesavealpha($out, true);
            imagefilledrectangle($out, 0, 0, $W, $H, imagecolorallocatealpha($out, 255, 255, 255, 127));
            imagecopyresampled($out, $im, 0, 0, 0, 0, $W, $H, $W * $SS, $H * $SS);
            imagedestroy($im);
            $im = $out;
        }
        imagesavealpha($im, true);
        return [$im, $oy / $SS];
    }
}

function polyArgs(array $pts, int $c): array { return PHP_VERSION_ID >= 80000 ? [$pts, $c] : [$pts, intdiv(count($pts), 2), $c]; }

function parseColor(string $c, array $def = [0, 0, 0]): array
{
    static $names = ['black' => '000000', 'hitam' => '000000', 'white' => 'ffffff', 'putih' => 'ffffff', 'red' => 'd32f2f',
        'merah' => 'd32f2f', 'blue' => '1565c0', 'biru' => '1565c0', 'green' => '2e7d32', 'hijau' => '2e7d32',
        'orange' => 'ef6c00', 'oranye' => 'ef6c00', 'jingga' => 'ef6c00', 'purple' => '6a1b9a', 'ungu' => '6a1b9a',
        'violet' => '6a1b9a', 'gray' => '757575', 'grey' => '757575', 'abu' => '757575', 'brown' => '6d4c41',
        'coklat' => '6d4c41', 'cokelat' => '6d4c41', 'pink' => 'e91e63', 'magenta' => 'c2185b', 'cyan' => '00acc1',
        'yellow' => 'f9a825', 'kuning' => 'f9a825', 'teal' => '00796b', 'navy' => '1a237e', 'olive' => '827717',
        'maroon' => '880e4f', 'lime' => '9e9d24', 'gold' => 'c79100', 'darkgray' => '424242', 'lightgray' => 'bdbdbd'];
    $c = strtolower(trim($c));
    $c = $names[$c] ?? ltrim($c, '#');
    if (preg_match('/^[0-9a-f]{3}$/', $c)) $c = $c[0] . $c[0] . $c[1] . $c[1] . $c[2] . $c[2];
    if (!preg_match('/^[0-9a-f]{6}$/', $c)) return $def;
    return [hexdec(substr($c, 0, 2)), hexdec(substr($c, 2, 2)), hexdec(substr($c, 4, 2))];
}

// ============================================================ diagnosis server: latex2.php?check=1
if (isset($_GET['check'])) {
    $probs = latexProblems();
    $gd = function_exists('gd_info') ? gd_info() : [];
    $rows = [
        'Versi PHP' => PHP_VERSION . (version_compare(PHP_VERSION, '7.1', '>=') ? ' ✔' : ' ✘ (butuh 7.1 atau lebih baru)'),
        'GD' => $gd ? ($gd['GD Version'] ?? 'ya') . ' ✔' : '✘ tidak aktif',
        'FreeType (huruf TTF)' => !empty($gd['FreeType Support']) ? '✔' : '✘',
        'PNG / JPEG / WebP / GIF' => implode(' / ', [!empty($gd['PNG Support']) ? '✔' : '✘', !empty($gd['JPEG Support']) ? '✔' : '✘',
            !empty($gd['WebP Support']) ? '✔' : '✘', !empty($gd['GIF Create Support']) ? '✔' : '✘']),
        'mbstring' => LATEX_MB_NATIVE ? '✔' : 'tidak aktif (dipakai pengganti bawaan, tetap jalan)',
        'memory_limit' => (string)ini_get('memory_limit'),
        'Folder font' => LATEX_FONTS . (is_dir(LATEX_FONTS) ? ' ✔' : ' ✘ tidak ada'),
        'open_basedir' => (string)ini_get('open_basedir') ?: '-',
    ];
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cek latex2.php</title>';
    echo '<body style="font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:30px auto;padding:0 16px"><h1 style="font-size:22px">Pemeriksaan server untuk latex2.php</h1><table style="border-collapse:collapse;width:100%">';
    foreach ($rows as $k => $v) echo '<tr><td style="padding:6px 10px;border-bottom:1px solid #ddd;font-weight:600">' . htmlspecialchars($k) . '</td><td style="padding:6px 10px;border-bottom:1px solid #ddd">' . htmlspecialchars($v) . '</td></tr>';
    echo '</table>';
    if ($probs) {
        echo '<h2 style="color:#b71c1c;font-size:18px">Masalah yang harus diperbaiki</h2><ol>';
        foreach ($probs as $pr) echo '<li>' . htmlspecialchars($pr) . '</li>';
        echo '</ol>';
    } else {
        echo '<h2 style="color:#1b5e20;font-size:18px">Semua kebutuhan terpenuhi ✔</h2><p>Contoh hasil render:</p>';
        echo '<p><img alt="contoh" src="?tex=' . rawurlencode('\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}') . '&amp;bg=white"></p>';
    }
    exit;
}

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
  Kode tanpa <code>$</code> dianggap rumus seluruhnya, seperti mode rumus biasa.</p>
<?php foreach (latexProblems() as $pr): ?>
  <p style="background:#fdecea;color:#8c1d18;border:1px solid #f5c2c0;border-radius:8px;padding:10px 14px"><b>Server belum siap:</b> <?= htmlspecialchars($pr) ?> <a href="latex2.php?check=1">Cek server</a></p>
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
if ($probs = latexProblems()) { latexFail(implode(' ', $probs) . ' (lihat latex2.php?check=1)'); exit; }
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

$etag = '"' . md5((string)($_SERVER['QUERY_STRING'] ?? '') . serialize($_POST) . filemtime(__FILE__)) . '"';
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
