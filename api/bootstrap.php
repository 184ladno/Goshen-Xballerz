<?php
/*
 * Shared code for every file in api/ (loaded with require, never opened
 * directly - api/.htaccess blocks it from the web).
 *
 *   - reads api/config.php
 *   - starts the login session (a secure cookie)
 *   - reads/writes the JSON files in the data folder
 *   - checks who is signed in and what they may do
 *
 * Saved files (in the data folder):
 *   users.json      staff accounts (passwords are stored hashed, never as text)
 *   content.json    website content edited by the admin (page text, coaches, FAQ)
 *   sessions.json   coaches' training sessions
 *   backups/        a copy of content.json before every save (last 30 kept)
 */

declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'bootstrap.php') {
    http_response_code(404);
    exit;
}

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

/* ---------- Replies ---------- */

function reply(array $data = [], int $status = 200): void
{
    http_response_code($status);
    echo json_encode(['ok' => $status < 400] + $data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(int $status, string $message): void
{
    reply(['message' => $message], $status);
}

/* ---------- Settings ---------- */

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    fail(500, 'The staff login is not set up yet: copy api/config.example.php to api/config.php.');
}
$CONFIG = require $configFile;

define('DATA_DIR', rtrim((string) ($CONFIG['data_dir'] ?? __DIR__ . '/../data'), '/\\'));
define('MAX_BODY_BYTES', 4 * 1024 * 1024);   // biggest save allowed (coach photos make content.json large)

foreach ([DATA_DIR, DATA_DIR . '/backups', DATA_DIR . '/php-sessions'] as $dir) {
    if (!is_dir($dir) && !@mkdir($dir, 0750, true)) {
        fail(500, 'The server cannot create the data folder. Check that PHP may write to it.');
    }
}
// Block the data folder from the web on Apache hosts, in case it sits inside the site.
if (!is_file(DATA_DIR . '/.htaccess')) {
    @file_put_contents(DATA_DIR . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
}
// One change at a time: two people saving at the same moment wait for each
// other, so neither save is lost. The lock is released when the request ends.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    $WRITE_LOCK = fopen(DATA_DIR . '/write.lock', 'c');
    if ($WRITE_LOCK) {
        flock($WRITE_LOCK, LOCK_EX);
    }
}

/* ---------- Login session ---------- */

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');
}

const SESSION_DAYS = 30;   // "Remember me" keeps staff signed in this long

function session_cookie_options(int $expires = 0): array
{
    return [
        'expires' => $expires,
        'path' => '/',
        'secure' => is_https(),
        'httponly' => true,     // JavaScript can't read it
        'samesite' => 'Lax',    // not sent from other websites' forms
    ];
}

// Our own session folder, so the host's clean-up doesn't sign people out early.
session_save_path(DATA_DIR . '/php-sessions');
ini_set('session.gc_maxlifetime', (string) (SESSION_DAYS * 86400));
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('gx_staff');
$cookie = session_cookie_options();
unset($cookie['expires']);
session_set_cookie_params($cookie + ['lifetime' => 0]);
session_start();

if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

/* ---------- JSON files in the data folder ---------- */

function data_path(string $name): string
{
    return DATA_DIR . '/' . $name;
}

function read_json(string $name, $default)
{
    $path = data_path($name);
    if (!is_file($path)) {
        return $default;
    }
    $handle = fopen($path, 'rb');
    if (!$handle) {
        return $default;
    }
    flock($handle, LOCK_SH);
    $text = stream_get_contents($handle);
    flock($handle, LOCK_UN);
    fclose($handle);
    $value = json_decode((string) $text, true);
    return $value === null ? $default : $value;
}

function write_json(string $name, $value): void
{
    $path = data_path($name);
    $json = json_encode($value, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        fail(500, 'The changes could not be saved.');
    }
    // Write to a temporary file first, then swap it in, so a half-written
    // file can never replace the real one.
    $lock = fopen($path . '.lock', 'c');
    if ($lock) {
        flock($lock, LOCK_EX);
    }
    $temp = $path . '.tmp';
    $written = file_put_contents($temp, $json) !== false && rename($temp, $path);
    if ($lock) {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    if (!$written) {
        fail(500, 'The changes could not be saved. Check that PHP may write to the data folder.');
    }
}

/* ---------- Staff accounts ---------- */

const ROLES = ['admin', 'coach'];

function load_users(): array
{
    $users = read_json('users.json', []);
    return is_array($users) ? $users : [];
}

function public_user(array $user): array
{
    return [
        'id' => $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'role' => $user['role'],
    ];
}

function find_user(array $users, string $id): ?array
{
    foreach ($users as $user) {
        if ($user['id'] === $id) {
            return $user;
        }
    }
    return null;
}

function current_user(): ?array
{
    $id = $_SESSION['user_id'] ?? null;
    if (!is_string($id)) {
        return null;
    }
    $user = find_user(load_users(), $id);
    // Password changed or account removed since signing in: sign out.
    if (!$user || ($_SESSION['password_stamp'] ?? '') !== ($user['password_changed'] ?? '')) {
        unset($_SESSION['user_id'], $_SESSION['password_stamp']);
        return null;
    }
    return $user;
}

function require_user(?string $role = null): array
{
    $user = current_user();
    if (!$user) {
        fail(401, 'Please sign in again.');
    }
    if ($role && $user['role'] !== $role) {
        fail(403, 'Your account is not allowed to do that.');
    }
    return $user;
}

function new_id(): string
{
    return bin2hex(random_bytes(8));
}

function valid_password(string $password): ?string
{
    if (mb_strlen($password) < 10) {
        return 'Please use a password of at least 10 characters.';
    }
    if (mb_strlen($password) > 200) {
        return 'That password is too long.';
    }
    return null;
}

function clean_text($value, int $max): string
{
    $text = trim(str_replace(["\r\n", "\r"], "\n", (string) $value));
    return mb_substr($text, 0, $max);
}

/* ---------- Requests that change something ---------- */

// Reads the JSON body of a POST request. Only JSON is accepted, and signed-in
// requests must carry the CSRF token from me.php, so other websites can't
// trigger changes while a coach is signed in.
function read_post(bool $needsToken = true): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        fail(405, 'Please use POST.');
    }
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        fail(415, 'Please send JSON.');
    }
    if ($needsToken && !hash_equals($_SESSION['csrf'], (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) {
        fail(403, 'Your session has expired. Please refresh the page and try again.');
    }
    $raw = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
    if ($raw === false || strlen($raw) > MAX_BODY_BYTES) {
        fail(413, 'That is too much to save at once (try smaller photos).');
    }
    $body = json_decode($raw, true);
    if (!is_array($body)) {
        fail(400, 'The request could not be read.');
    }
    return $body;
}

// After a successful sign-in (login.php and setup.php).
function start_signed_in_session(array $user, bool $remember): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['password_stamp'] = $user['password_changed'] ?? '';
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    if ($remember) {
        setcookie(session_name(), session_id(), session_cookie_options(time() + SESSION_DAYS * 86400));
    }
}

function home_for(array $user): string
{
    return $user['role'] === 'admin' ? 'dashboard.html' : 'coach-sessions.html';
}
