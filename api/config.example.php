<?php
/*
 * Staff login settings.
 *
 * 1. Copy this file to  api/config.php  (same folder) and fill it in.
 * 2. Upload config.php to your host with the rest of the site.
 *    It is private: it is not in git (.gitignore) and api/.htaccess blocks
 *    it from the web.
 * 3. Open  setup.html  on the live site and create the first admin account
 *    with the setup code below. After that, setup is switched off and the
 *    admin adds coach logins from the dashboard.
 */
return [
    // A long secret phrase, used ONCE to create the first admin account at
    // setup.html. Make up your own (at least 12 characters) - never leave this one.
    'setup_code' => 'CHANGE-ME-to-your-own-long-secret-phrase',

    // Folder where accounts, website content and coach sessions are saved.
    // PHP must be allowed to write to it. The default (the site's data/
    // folder) is blocked from the web by data/.htaccess on Apache hosts.
    // Safer still: a folder OUTSIDE public_html, e.g.
    //     'data_dir' => __DIR__ . '/../../goshen-data',
    'data_dir' => __DIR__ . '/../data',
];
