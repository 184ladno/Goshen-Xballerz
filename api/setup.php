<?php
/*
 * POST api/setup.php   { setupCode, name, email, password }
 * Creates the FIRST admin account (used by setup.html). Needs the
 * setup_code from api/config.php, and only works while no admin exists.
 */
require __DIR__ . '/bootstrap.php';

$body = read_post(false);
$users = load_users();
foreach ($users as $user) {
    if ($user['role'] === 'admin') {
        fail(403, 'Setup is already done. Please sign in on the staff login page.');
    }
}

$code = (string) ($CONFIG['setup_code'] ?? '');
if (strlen($code) < 12 || str_starts_with($code, 'CHANGE-ME')) {
    fail(500, 'Choose your own setup_code in api/config.php first (at least 12 characters).');
}
if (!hash_equals($code, (string) ($body['setupCode'] ?? ''))) {
    sleep(1);
    fail(403, "That setup code isn't right.");
}

$name = clean_text($body['name'] ?? '', 80);
$email = strtolower(clean_text($body['email'] ?? '', 200));
$password = (string) ($body['password'] ?? '');
if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail(400, 'Please enter your name and a valid email address.');
}
if ($problem = valid_password($password)) {
    fail(400, $problem);
}

$admin = [
    'id' => new_id(),
    'name' => $name,
    'email' => $email,
    'role' => 'admin',
    'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    'password_changed' => (string) time(),
    'created' => date('c'),
];
$users[] = $admin;
write_json('users.json', $users);

start_signed_in_session($admin, false);
reply(['user' => public_user($admin), 'home' => home_for($admin), 'csrf' => $_SESSION['csrf']]);
