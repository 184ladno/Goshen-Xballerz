<?php
/*
 * POST api/logout.php
 * Signs out and deletes the login cookie.
 */
require __DIR__ . '/bootstrap.php';

read_post();
$_SESSION = [];
session_destroy();
setcookie(session_name(), '', session_cookie_options(time() - 3600));
reply();
