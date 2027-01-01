<?php
/*
 * POST api/account.php { currentPassword, newPassword }
 * Any signed-in coach or admin changes their own password.
 */
require __DIR__ . '/bootstrap.php';

$me = require_user();
$body = read_post();

if (!password_verify((string) ($body['currentPassword'] ?? ''), $me['password_hash'])) {
    fail(400, "Your current password isn't right.");
}
$password = (string) ($body['newPassword'] ?? '');
if ($problem = valid_password($password)) {
    fail(400, $problem);
}

$users = load_users();
foreach ($users as $i => $user) {
    if ($user['id'] === $me['id']) {
        $users[$i]['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
        $users[$i]['password_changed'] = (string) time();
        $_SESSION['password_stamp'] = $users[$i]['password_changed'];   // stay signed in here
    }
}
write_json('users.json', $users);
reply(['message' => 'Password changed.']);
