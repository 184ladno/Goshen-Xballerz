<?php
/*
 * Coaches' training sessions (coach-sessions.html). Private: a coach only
 * sees and changes their own; the admin sees everyone's.
 *
 * GET  api/sessions.php                                   { sessions }
 * POST api/sessions.php { action: "save", id?, date, time, location, group, notes }
 * POST api/sessions.php { action: "delete", id }
 */
require __DIR__ . '/bootstrap.php';

$me = require_user();
$isAdmin = $me['role'] === 'admin';
$sessions = read_json('sessions.json', []);
if (!is_array($sessions)) {
    $sessions = [];
}

// The list this person may see, with each coach's name, soonest first.
function visible_sessions(array $sessions, array $me, bool $isAdmin): array
{
    $names = [];
    foreach (load_users() as $user) {
        $names[$user['id']] = $user['name'];
    }
    $list = [];
    foreach ($sessions as $session) {
        if ($isAdmin || $session['ownerId'] === $me['id']) {
            $session['coachName'] = $names[$session['ownerId']] ?? 'Removed coach';
            $session['mine'] = $session['ownerId'] === $me['id'];
            $list[] = $session;
        }
    }
    usort($list, fn ($a, $b) => strcmp($a['date'] . $a['time'], $b['date'] . $b['time']));
    return $list;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    reply(['sessions' => visible_sessions($sessions, $me, $isAdmin)]);
}

$body = read_post();
$action = $body['action'] ?? '';
$id = (string) ($body['id'] ?? '');

// Finds a session this person may change (their own; the admin: any).
$index = null;
if ($id !== '') {
    foreach ($sessions as $i => $session) {
        if ($session['id'] === $id && ($isAdmin || $session['ownerId'] === $me['id'])) {
            $index = $i;
        }
    }
    if ($index === null) {
        fail(404, 'That session no longer exists. Please refresh the page.');
    }
}

if ($action === 'save') {
    $date = (string) ($body['date'] ?? '');
    $time = (string) ($body['time'] ?? '');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !checkdate((int) substr($date, 5, 2), (int) substr($date, 8, 2), (int) substr($date, 0, 4))) {
        fail(400, 'Please choose a date.');
    }
    if ($time !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) {
        fail(400, 'Please enter the time like 17:30.');
    }
    $fields = [
        'date' => $date,
        'time' => $time,
        'location' => clean_text($body['location'] ?? '', 120),
        'group' => clean_text($body['group'] ?? '', 120),
        'notes' => clean_text($body['notes'] ?? '', 2000),
        'updated' => date('c'),
    ];
    if ($index === null) {
        $sessions[] = ['id' => new_id(), 'ownerId' => $me['id'], 'created' => date('c')] + $fields;
    } else {
        $sessions[$index] = $fields + $sessions[$index];
    }
    write_json('sessions.json', $sessions);
    reply(['sessions' => visible_sessions($sessions, $me, $isAdmin)]);
}

if ($action === 'delete' && $index !== null) {
    array_splice($sessions, $index, 1);
    write_json('sessions.json', $sessions);
    reply(['sessions' => visible_sessions($sessions, $me, $isAdmin)]);
}

fail(400, 'Unknown action.');
