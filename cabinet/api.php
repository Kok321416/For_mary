<?php
/**
 * API админки. Совместимо с PHP 5.4+ (на хостинге иногда стоит старая версия).
 */
error_reporting(0);
ini_set('display_errors', '0');

if (function_exists('session_status')) {
  if (session_status() !== PHP_SESSION_ACTIVE) {
    @session_start();
  }
} else {
  if (session_id() === '') {
    @session_start();
  }
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$root = dirname(__DIR__);
$contentFile = $root . DIRECTORY_SEPARATOR . 'content' . DIRECTORY_SEPARATOR . 'site.json';
$imagesDir = $root . DIRECTORY_SEPARATOR . 'images';
$credentialsFile = __DIR__ . DIRECTORY_SEPARATOR . 'credentials.php';

function respond($code, $payload) {
  http_response_code($code);
  echo json_encode($payload);
  exit;
}

function safe_equals($a, $b) {
  $a = (string)$a;
  $b = (string)$b;
  if (function_exists('hash_equals')) {
    return hash_equals($a, $b);
  }
  if (strlen($a) !== strlen($b)) {
    return false;
  }
  $res = 0;
  $len = strlen($a);
  for ($i = 0; $i < $len; $i++) {
    $res |= ord($a[$i]) ^ ord($b[$i]);
  }
  return $res === 0;
}

if (!is_file($credentialsFile)) {
  respond(500, array('ok' => false, 'error' => 'Нет credentials.php'));
}

$credentials = include $credentialsFile;
if (!is_array($credentials)) {
  respond(500, array('ok' => false, 'error' => 'credentials.php повреждён'));
}

function requireAuth() {
  if (empty($_SESSION['admin_logged_in'])) {
    respond(401, array('ok' => false, 'error' => 'Нужен вход'));
  }
}

function readJsonBody() {
  $raw = file_get_contents('php://input');
  $data = json_decode($raw ? $raw : '', true);
  if (!is_array($data)) {
    respond(400, array('ok' => false, 'error' => 'Некорректный JSON'));
  }
  return $data;
}

$action = '';
if (isset($_GET['action'])) {
  $action = $_GET['action'];
} elseif (isset($_POST['action'])) {
  $action = $_POST['action'];
}

if ($action === 'ping') {
  respond(200, array('ok' => true, 'php' => PHP_VERSION));
}

if ($action === 'status') {
  respond(200, array(
    'ok' => true,
    'logged_in' => !empty($_SESSION['admin_logged_in']),
  ));
}

if ($action === 'login') {
  $data = readJsonBody();
  $username = isset($data['username']) ? trim((string)$data['username']) : '';
  $password = isset($data['password']) ? (string)$data['password'] : '';
  $hash = hash('sha256', $password);

  $userOk = safe_equals($credentials['username'], $username);
  $passOk = safe_equals($credentials['password_sha256'], $hash);

  if (!$userOk || !$passOk) {
    respond(403, array('ok' => false, 'error' => 'Неверный логин или пароль'));
  }

  $_SESSION['admin_logged_in'] = true;
  respond(200, array('ok' => true));
}

if ($action === 'logout') {
  $_SESSION = array();
  if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    $secure = !empty($p['secure']);
    $httponly = !empty($p['httponly']);
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $secure, $httponly);
  }
  @session_destroy();
  respond(200, array('ok' => true));
}

if ($action === 'get') {
  requireAuth();
  if (!is_file($contentFile)) {
    respond(404, array('ok' => false, 'error' => 'Файл content/site.json не найден'));
  }
  $json = file_get_contents($contentFile);
  $data = json_decode($json ? $json : '', true);
  if (!is_array($data)) {
    respond(500, array('ok' => false, 'error' => 'site.json повреждён'));
  }
  respond(200, array('ok' => true, 'data' => $data));
}

if ($action === 'save') {
  requireAuth();
  $data = readJsonBody();
  if (!isset($data['data']) || !is_array($data['data'])) {
    respond(400, array('ok' => false, 'error' => 'Нет данных для сохранения'));
  }
  $flags = 0;
  if (defined('JSON_UNESCAPED_UNICODE')) $flags = $flags | JSON_UNESCAPED_UNICODE;
  if (defined('JSON_UNESCAPED_SLASHES')) $flags = $flags | JSON_UNESCAPED_SLASHES;
  if (defined('JSON_PRETTY_PRINT')) $flags = $flags | JSON_PRETTY_PRINT;
  $encoded = json_encode($data['data'], $flags);
  if ($encoded === false) {
    respond(500, array('ok' => false, 'error' => 'Не удалось сериализовать JSON'));
  }
  $dir = dirname($contentFile);
  if (!is_dir($dir) && !@mkdir($dir, 0755, true)) {
    respond(500, array('ok' => false, 'error' => 'Не удалось создать папку content'));
  }
  if (@file_put_contents($contentFile, $encoded . "\n") === false) {
    respond(500, array('ok' => false, 'error' => 'Не удалось записать site.json (права?)'));
  }
  respond(200, array('ok' => true));
}

if ($action === 'upload') {
  requireAuth();
  if (empty($_FILES['file'])) {
    respond(400, array('ok' => false, 'error' => 'Файл не передан'));
  }
  $file = $_FILES['file'];
  if (!isset($file['error']) || $file['error'] !== UPLOAD_ERR_OK) {
    respond(400, array('ok' => false, 'error' => 'Ошибка загрузки файла'));
  }
  if (!isset($file['size']) || $file['size'] > 8 * 1024 * 1024) {
    respond(400, array('ok' => false, 'error' => 'Файл больше 8 МБ'));
  }

  $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
  $allowedExt = array('jpg' => 1, 'jpeg' => 1, 'png' => 1, 'webp' => 1, 'gif' => 1);
  if (!isset($allowedExt[$ext])) {
    respond(400, array('ok' => false, 'error' => 'Можно только JPG, PNG, WEBP, GIF'));
  }
  if ($ext === 'jpeg') $ext = 'jpg';

  if (!is_dir($imagesDir) && !@mkdir($imagesDir, 0755, true)) {
    respond(500, array('ok' => false, 'error' => 'Не удалось создать папку images'));
  }

  $base = preg_replace('/[^a-zA-Z0-9_-]+/', '-', pathinfo($file['name'], PATHINFO_FILENAME));
  $base = trim($base ? $base : 'image', '-');
  $name = $base . '-' . date('Ymd-His') . '.' . $ext;
  $dest = $imagesDir . DIRECTORY_SEPARATOR . $name;

  if (!@move_uploaded_file($file['tmp_name'], $dest)) {
    respond(500, array('ok' => false, 'error' => 'Не удалось сохранить файл (права?)'));
  }

  respond(200, array(
    'ok' => true,
    'path' => 'images/' . $name,
  ));
}

respond(404, array('ok' => false, 'error' => 'Неизвестное действие'));
