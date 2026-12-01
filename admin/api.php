<?php
declare(strict_types=1);

session_start();
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$root = dirname(__DIR__);
$contentFile = $root . '/content/site.json';
$imagesDir = $root . '/images';
$credentials = require __DIR__ . '/credentials.php';

function respond(int $code, array $payload): void {
  http_response_code($code);
  echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

function requireAuth(): void {
  if (empty($_SESSION['admin_logged_in'])) {
    respond(401, ['ok' => false, 'error' => 'Нужен вход']);
  }
}

function readJsonBody(): array {
  $raw = file_get_contents('php://input');
  $data = json_decode($raw ?: '', true);
  if (!is_array($data)) {
    respond(400, ['ok' => false, 'error' => 'Некорректный JSON']);
  }
  return $data;
}

$action = $_GET['action'] ?? ($_POST['action'] ?? '');

if ($action === 'status') {
  respond(200, [
    'ok' => true,
    'logged_in' => !empty($_SESSION['admin_logged_in']),
  ]);
}

if ($action === 'login') {
  $data = readJsonBody();
  $username = trim((string)($data['username'] ?? ''));
  $password = (string)($data['password'] ?? '');
  $hash = hash('sha256', $password);

  $userOk = hash_equals($credentials['username'], $username);
  $passOk = hash_equals($credentials['password_sha256'], $hash);

  if (!$userOk || !$passOk) {
    respond(403, ['ok' => false, 'error' => 'Неверный логин или пароль']);
  }

  $_SESSION['admin_logged_in'] = true;
  respond(200, ['ok' => true]);
}

if ($action === 'logout') {
  $_SESSION = [];
  if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
  }
  session_destroy();
  respond(200, ['ok' => true]);
}

if ($action === 'get') {
  requireAuth();
  if (!is_file($contentFile)) {
    respond(404, ['ok' => false, 'error' => 'Файл content/site.json не найден']);
  }
  $json = file_get_contents($contentFile);
  $data = json_decode($json ?: '', true);
  if (!is_array($data)) {
    respond(500, ['ok' => false, 'error' => 'site.json повреждён']);
  }
  respond(200, ['ok' => true, 'data' => $data]);
}

if ($action === 'save') {
  requireAuth();
  $data = readJsonBody();
  if (!isset($data['data']) || !is_array($data['data'])) {
    respond(400, ['ok' => false, 'error' => 'Нет данных для сохранения']);
  }
  $encoded = json_encode($data['data'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
  if ($encoded === false) {
    respond(500, ['ok' => false, 'error' => 'Не удалось сериализовать JSON']);
  }
  if (!is_dir(dirname($contentFile))) {
    mkdir(dirname($contentFile), 0755, true);
  }
  if (file_put_contents($contentFile, $encoded . "\n") === false) {
    respond(500, ['ok' => false, 'error' => 'Не удалось записать site.json']);
  }
  respond(200, ['ok' => true]);
}

if ($action === 'upload') {
  requireAuth();
  if (empty($_FILES['file'])) {
    respond(400, ['ok' => false, 'error' => 'Файл не передан']);
  }
  $file = $_FILES['file'];
  if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    respond(400, ['ok' => false, 'error' => 'Ошибка загрузки файла']);
  }
  if (($file['size'] ?? 0) > 8 * 1024 * 1024) {
    respond(400, ['ok' => false, 'error' => 'Файл больше 8 МБ']);
  }

  $finfo = new finfo(FILEINFO_MIME_TYPE);
  $mime = $finfo->file($file['tmp_name']);
  $allowed = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
  ];
  if (!isset($allowed[$mime])) {
    respond(400, ['ok' => false, 'error' => 'Можно только JPG, PNG, WEBP, GIF']);
  }

  if (!is_dir($imagesDir)) {
    mkdir($imagesDir, 0755, true);
  }

  $base = preg_replace('/[^a-zA-Z0-9_-]+/', '-', pathinfo($file['name'], PATHINFO_FILENAME));
  $base = trim($base ?: 'image', '-');
  $name = $base . '-' . date('Ymd-His') . '.' . $allowed[$mime];
  $dest = $imagesDir . '/' . $name;

  if (!move_uploaded_file($file['tmp_name'], $dest)) {
    respond(500, ['ok' => false, 'error' => 'Не удалось сохранить файл']);
  }

  respond(200, [
    'ok' => true,
    'path' => 'images/' . $name,
  ]);
}

respond(404, ['ok' => false, 'error' => 'Неизвестное действие']);
