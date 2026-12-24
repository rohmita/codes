<?php
/**
 * API antrean cetak. Letakkan di folder yang dipantau (mis. /print/).
 *
 *   GET  api.php?action=list                     daftar PDF/DOCX
 *   GET  api.php?action=download&id=..           unduh satu file
 *   POST api.php?action=delete  (id, version)    hapus file yang sudah dicetak
 *
 * Setiap permintaan wajib membawa header X-Print-Token.
 */

const EKSTENSI = ['pdf', 'docx'];

function kirim(int $status, array $data)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

/** Semua file yang boleh dicetak: [id => [path, name, size, version]]. */
function daftar_file(): array
{
    clearstatcache();
    $hasil = [];
    foreach (scandir(__DIR__) ?: [] as $nama) {
        $path = __DIR__ . DIRECTORY_SEPARATOR . $nama;
        // Lewati file tersembunyi dan file kunci milik Word (~$nama.docx).
        if ($nama[0] === '.' || strpos($nama, '~$') === 0) continue;
        if (!in_array(strtolower(pathinfo($nama, PATHINFO_EXTENSION)), EKSTENSI, true)) continue;
        if (is_link($path) || !is_file($path)) continue;

        $ukuran = filesize($path);
        $hasil[sha1($nama)] = [
            'path' => $path,
            'name' => $nama,
            'size' => $ukuran,
            'version' => filemtime($path) . '-' . $ukuran,
        ];
    }
    return $hasil;
}

/** File hanya dicari lewat id di daftar, jadi klien tidak pernah mengirim path. */
function cari_file($id): array
{
    $semua = daftar_file();
    if (!is_string($id) || !isset($semua[$id])) kirim(404, ['error' => 'File tidak ditemukan']);
    return $semua[$id];
}

if (!is_file(__DIR__ . '/config.php')) kirim(500, ['error' => 'config.php belum dibuat']);
$token = (string) ((require __DIR__ . '/config.php')['token'] ?? '');
if (strlen($token) < 20) kirim(500, ['error' => 'Token di config.php belum diganti (minimal 20 karakter)']);
if (!hash_equals($token, (string) ($_SERVER['HTTP_X_PRINT_TOKEN'] ?? ''))) {
    kirim(403, ['error' => 'Token salah']);
}

switch ($_GET['action'] ?? '') {
    case 'list':
        $keluar = [];
        foreach (daftar_file() as $id => $f) {
            $keluar[] = ['id' => $id, 'name' => $f['name'], 'size' => $f['size'], 'version' => $f['version']];
        }
        kirim(200, ['files' => $keluar]);

    case 'download':
        $f = cari_file($_GET['id'] ?? null);
        while (ob_get_level()) ob_end_clean();
        header('Content-Type: application/octet-stream');
        header('Content-Length: ' . $f['size']);
        header('Cache-Control: no-store');
        readfile($f['path']);
        exit;

    case 'delete':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') kirim(405, ['error' => 'Gunakan POST']);
        $f = cari_file($_POST['id'] ?? null);
        // File diganti sejak dicetak: jangan dihapus, versi barunya belum dicetak.
        if (($_POST['version'] ?? '') !== $f['version']) kirim(409, ['error' => 'File sudah berubah']);
        if (!@unlink($f['path'])) kirim(500, ['error' => 'Gagal menghapus, periksa izin folder']);
        kirim(200, ['deleted' => $f['name']]);

    default:
        kirim(400, ['error' => 'action tidak dikenal']);
}
