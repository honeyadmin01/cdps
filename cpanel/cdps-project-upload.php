<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$configFile = dirname(__DIR__, 2) . '/cdps-upload-config.php';
if (!is_file($configFile)) {
    http_response_code(503);
    echo json_encode(['error' => 'Upload cPanel belum dikonfigurasi.']);
    exit;
}
$config = require $configFile;
$expectedToken = is_array($config) ? (string)($config['token'] ?? '') : '';
$providedToken = (string)($_SERVER['HTTP_X_CDPS_TOKEN'] ?? '');
if (strlen($expectedToken) < 32 || !hash_equals($expectedToken, $providedToken)) {
    http_response_code(401);
    echo json_encode(['error' => 'Akses upload ditolak.']);
    exit;
}

$root = is_array($config) ? (string)($config['portfolio_dir'] ?? '') : '';
if ($root === '') {
    http_response_code(503);
    echo json_encode(['error' => 'Folder foto belum dikonfigurasi.']);
    exit;
}
if (!is_dir($root) && !mkdir($root, 0750, true) && !is_dir($root)) {
    http_response_code(500);
    echo json_encode(['error' => 'Folder foto tidak dapat dibuat.']);
    exit;
}

function valid_media_path(string $path): bool {
    if (!preg_match('~^(\d{4}-\d{2}-\d{2})/([0-9a-f-]{36})/([0-9a-f-]{36})\.jpg$~i', $path, $matches)) {
        return false;
    }
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $matches[1]);
    return $date !== false && $date->format('Y-m-d') === $matches[1];
}

function safe_media_file(string $root, string $path): ?string {
    if (!valid_media_path($path)) return null;
    $rootReal = realpath($root);
    $fileReal = realpath($root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $path));
    if ($rootReal === false || $fileReal === false || !str_starts_with($fileReal, $rootReal . DIRECTORY_SEPARATOR) || !is_file($fileReal)) {
        return null;
    }
    return $fileReal;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    $path = (string)($_GET['path'] ?? '');
    $file = safe_media_file($root, $path);
    if ($file === null) {
        http_response_code(404);
        echo json_encode(['error' => 'Foto tidak ditemukan.']);
        exit;
    }
    header('Content-Type: image/jpeg');
    header('Content-Disposition: inline');
    header('X-Content-Type-Options: nosniff');
    header('Content-Length: ' . filesize($file));
    readfile($file);
    exit;
}

if ($method === 'DELETE') {
    $path = (string)($_GET['path'] ?? '');
    $file = safe_media_file($root, $path);
    if ($file === null) {
        http_response_code(404);
        echo json_encode(['error' => 'Foto tidak ditemukan.']);
        exit;
    }
    if (!unlink($file)) {
        http_response_code(500);
        echo json_encode(['error' => 'Foto tidak dapat dihapus.']);
        exit;
    }
    echo json_encode(['success' => true]);
    exit;
}

if ($method !== 'POST') {
    header('Allow: GET, POST, DELETE');
    http_response_code(405);
    echo json_encode(['error' => 'Metode tidak didukung.']);
    exit;
}

$studentId = (string)($_POST['student_id'] ?? '');
$file = $_FILES['file'] ?? null;
if (!preg_match('/^[0-9a-f-]{36}$/i', $studentId) || !is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'Data siswa atau foto tidak valid.']);
    exit;
}
if ((int)$file['size'] <= 0 || (int)$file['size'] > 1572864) {
    http_response_code(413);
    echo json_encode(['error' => 'Ukuran foto melebihi 1,5 MB.']);
    exit;
}
$imageInfo = @getimagesize((string)$file['tmp_name']);
$mime = (new finfo(FILEINFO_MIME_TYPE))->file((string)$file['tmp_name']);
if ($mime !== 'image/jpeg' || $imageInfo === false || $imageInfo['mime'] !== 'image/jpeg') {
    http_response_code(415);
    echo json_encode(['error' => 'Foto harus berupa JPG yang valid.']);
    exit;
}

date_default_timezone_set('Asia/Jakarta');
$dateFolder = date('Y-m-d');
$destinationDir = rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . $dateFolder . DIRECTORY_SEPARATOR . strtolower($studentId);
if (!is_dir($destinationDir) && !mkdir($destinationDir, 0750, true) && !is_dir($destinationDir)) {
    http_response_code(500);
    echo json_encode(['error' => 'Subfolder foto tidak dapat dibuat.']);
    exit;
}
$hex = bin2hex(random_bytes(16));
$filename = substr($hex, 0, 8) . '-' . substr($hex, 8, 4) . '-4' . substr($hex, 13, 3) . '-a' . substr($hex, 17, 3) . '-' . substr($hex, 20, 12) . '.jpg';
$destination = $destinationDir . DIRECTORY_SEPARATOR . $filename;
if (!move_uploaded_file((string)$file['tmp_name'], $destination)) {
    http_response_code(500);
    echo json_encode(['error' => 'Foto tidak dapat disimpan.']);
    exit;
}
chmod($destination, 0640);
echo json_encode(['path' => $dateFolder . '/' . strtolower($studentId) . '/' . $filename]);
