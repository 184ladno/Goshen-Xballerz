<?php
/*
 * GET api/me.php
 * Who is signed in (or null), the CSRF token the page must send with every
 * change, and whether the first admin still has to be created (setup.html).
 */
require __DIR__ . '/bootstrap.php';

$user = current_user();
$hasAdmin = false;
foreach (load_users() as $account) {
    if ($account['role'] === 'admin') {
        $hasAdmin = true;
        break;
    }
}

reply([
    'user' => $user ? public_user($user) : null,
    'home' => $user ? home_for($user) : null,
    'csrf' => $_SESSION['csrf'],
    'setupNeeded' => !$hasAdmin,
]);
