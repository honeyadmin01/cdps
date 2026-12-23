<?php
declare(strict_types=1);

$configFile = dirname(__DIR__, 2) . '/cdps-upload-config.php';
if (!is_file($configFile)) {
    http_response_code(503);
    exit('Media endpoint belum dikonfigurasi.');
}
$config = require $configFile;
$token = is_array($config) ? (string)($config['token'] ?? '') : '';
$root = is_array($config) ? (string)($config['portfolio_dir'] ?? '') : '';
$path = (string)($_GET['path'] ?? '');
$expires = filter_var($_GET['expires'] ?? null, FILTER_VALIDATE_INT);
$signature = strtolower((string)($_GET['signature'] ?? ''));

if (strlen($token) < 32 || $root === '' || $expires === false || $expires < time() || $expires > time() + 600
    || !preg_match('~^\d{4}-\d{2}-\d{2}/[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$~i', $path)
    || !preg_match('/^[0-9a-f]{64}$/', $signature)) {
    http_response_code(403);
    exit('Tautan foto tidak valid atau sudah kedaluwarsa.');
}

$expected = hash_hmac('sha256', $path . "\n" . $expires, $token);
if (!hash_equals($expected, $signature)) {
    http_response_code(403);
    exit('Tautan foto tidak valid atau sudah kedaluwarsa.');
}

$rootReal = realpath($root);
$fileReal = realpath(rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $path));
if ($rootReal === false || $fileReal === false || !str_starts_with($fileReal, $rootReal . DIRECTORY_SEPARATOR) || !is_file($fileReal)) {
    http_response_code(404);
    exit('Foto tidak ditemukan.');
}

header('Content-Type: image/jpeg');
header('Content-Disposition: inline');
header('Cache-Control: private, max-age=60');
header('X-Content-Type-Options: nosniff');
header('Content-Length: ' . filesize($fileReal));
readfile($fileReal);
