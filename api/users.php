<?php
/*
 * Staff accounts - admin only (the "Staff logins" panel on the dashboard).
 *
 * GET  api/users.php                                       list of accounts
 * POST api/users.php { action: "create", name, email, role, password }
 * POST api/users.php { action: "reset-password", id, password }
 * POST api/users.php { action: "delete", id }
 */
require __DIR__ . '/bootstrap.php';

$me = require_user('admin');
$users = load_users();

function list_reply(array $users): void
{
    reply(['users' => array_map('public_user', $users)]);
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    list_reply($users);
}

$body = read_post();
$action = $body['action'] ?? '';

if ($action === 'create') {
    $name = clean_text($body['name'] ?? '', 80);
    $email = strtolower(clean_text($body['email'] ?? '', 200));
    $role = in_array($body['role'] ?? '', ROLES, true) ? $body['role'] : 'coach';
    $password = (string) ($body['password'] ?? '');
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail(400, 'Please enter a name and a valid email address.');
    }
    foreach ($users as $user) {
        if ($user['email'] === $email) {
            fail(400, 'There is already a login with that email address.');
        }
    }
    if ($problem = valid_password($password)) {
        fail(400, $problem);
    }
    $users[] = [
        'id' => new_id(),
        'name' => $name,
        'email' => $email,
        'role' => $role,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        'password_changed' => (string) time(),
        'created' => date('c'),
    ];
    write_json('users.json', $users);
    list_reply($users);
}

$id = (string) ($body['id'] ?? '');
$index = null;
foreach ($users as $i => $user) {
    if ($user['id'] === $id) {
        $index = $i;
    }
}
if ($index === null) {
    fail(404, 'That login no longer exists. Please refresh the page.');
}

if ($action === 'reset-password') {
    $password = (string) ($body['password'] ?? '');
    if ($problem = valid_password($password)) {
        fail(400, $problem);
    }
    $users[$index]['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
    $users[$index]['password_changed'] = (string) time();   // signs them out everywhere
    write_json('users.json', $users);
    if ($users[$index]['id'] === $me['id']) {
        $_SESSION['password_stamp'] = $users[$index]['password_changed'];
    }
    list_reply($users);
}

if ($action === 'delete') {
    if ($users[$index]['id'] === $me['id']) {
        fail(400, "You can't remove your own login.");
    }
    array_splice($users, $index, 1);
    write_json('users.json', $users);
    list_reply($users);
}

fail(400, 'Unknown action.');
