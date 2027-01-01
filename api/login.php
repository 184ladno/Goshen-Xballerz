<?php
/*
 * POST api/login.php   { email, password, remember }
 * Signs a coach or the admin in. After 5 wrong tries from the same
 * connection in 15 minutes, further tries are refused for a while.
 */
require __DIR__ . '/bootstrap.php';

$body = read_post(false);
$email = strtolower(clean_text($body['email'] ?? '', 200));
$password = (string) ($body['password'] ?? '');
$remember = !empty($body['remember']);

/* --- Too many wrong tries? --- */
const MAX_TRIES = 5;
const TRY_WINDOW = 15 * 60;
$visitor = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $email);
$attempts = read_json('login-attempts.json', []);
$now = time();
foreach ($attempts as $key => $times) {
    $attempts[$key] = array_values(array_filter($times, fn ($t) => $t > $now - TRY_WINDOW));
    if (!$attempts[$key]) {
        unset($attempts[$key]);
    }
}
if (count($attempts[$visitor] ?? []) >= MAX_TRIES) {
    fail(429, 'Too many wrong tries. Please wait 15 minutes and try again.');
}

/* --- Check the email and password --- */
$match = null;
foreach (load_users() as $user) {
    if ($user['email'] === $email) {
        $match = $user;
        break;
    }
}
// Always run password_verify, so a wrong email takes as long as a wrong password.
$hash = $match['password_hash'] ?? password_hash('no-such-account', PASSWORD_DEFAULT);
$passwordOk = password_verify($password, $hash);

if (!$match || !$passwordOk) {
    $attempts[$visitor][] = $now;
    write_json('login-attempts.json', $attempts);
    fail(401, "That email or password isn't right. Please try again.");
}

unset($attempts[$visitor]);
write_json('login-attempts.json', $attempts);

start_signed_in_session($match, $remember);
reply([
    'user' => public_user($match),
    'home' => home_for($match),
    'csrf' => $_SESSION['csrf'],
]);
