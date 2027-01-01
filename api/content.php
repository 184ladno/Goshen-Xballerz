<?php
/*
 * Website content edited by the admin: page text, the coach cards and the
 * FAQ questions. Every page loads it, so all visitors see the same changes.
 *
 * GET  api/content.php            anyone: { data }
 * POST api/content.php { data }   admin only: saves it (a backup of the old
 *                                 version is kept in data/backups/)
 */
require __DIR__ . '/bootstrap.php';

const CONTENT_KEYS = ['pages', 'coaches', 'faq'];
const BACKUPS_KEPT = 30;

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $data = read_json('content.json', []);
    reply(['data' => is_array($data) && $data ? $data : new stdClass()]);
}

require_user('admin');
$body = read_post();
$data = $body['data'] ?? null;
if (!is_array($data)) {
    fail(400, 'Nothing to save.');
}

// Keep only the parts the website uses.
$clean = [];
foreach (CONTENT_KEYS as $key) {
    if (array_key_exists($key, $data) && is_array($data[$key])) {
        $clean[$key] = $data[$key];
    }
}

// Backup of the current version, then tidy old backups.
$current = data_path('content.json');
if (is_file($current)) {
    @copy($current, data_path('backups/content-' . date('Y-m-d-His') . '.json'));
    $backups = glob(data_path('backups/content-*.json')) ?: [];
    sort($backups);
    foreach (array_slice($backups, 0, max(0, count($backups) - BACKUPS_KEPT)) as $old) {
        @unlink($old);
    }
}

write_json('content.json', $clean ?: new stdClass());
reply(['data' => $clean ?: new stdClass()]);
