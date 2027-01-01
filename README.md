# Goshen XBallerz

Website for Goshen XBallerz football coaching. Plain HTML, CSS and JavaScript – no build step.
Open `index.html` in a browser to view it.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home page (hero, Meet Gareth, "Built around every player" scroll section, reviews) |
| `about.html` | About page (story rows + video) |
| `coaches.html` | Coaches page (team cards that open a profile pop-up) |
| `contact.html` | Contact page (enquiry form + phone/email details) |
| `coach-login.html` | Staff login for the admin and coaches (see "Staff login" below) |
| `dashboard.html` | Admin dashboard: coaches, FAQ, page text, staff logins (admin only) |
| `coach-sessions.html` | Private sessions page for coaches |
| `setup.html` | Creates the first admin account, once |
| `api/` | The PHP files behind the login and saving |
| `data/` | Saved accounts, content and sessions (on the host, not in git) |
| `camps.html` | Camps page (winter, Easter and summer camps) |
| `membership.html` | Membership page |
| `coaching.html` | Not built yet (empty) |
| `styles.css` | All styling for every page. Table of contents at the top |
| `script.js` | All interactive features. **Settings at the top** (contact email, FAQ questions) |
| `images/` | All images, in WebP format |

## Common edits

- **Change site colours:** `styles.css` → section 1 "Colours & settings" (`--gold`, `--cream`, …).
- **Change FAQ questions:** `script.js` → `POPULAR_QUESTIONS` at the top.
- **Change the contact email:** `script.js` → `CONTACT_EMAIL`, and the email link in `contact.html`.
- **Change the menu, header or footer:** they are copied into every page, so edit all four `.html` files.
- **Add a coach:** add an entry to `COACHES` in the Settings at the top of `script.js` (or use the admin dashboard).
- **Add a camp:** in `camps.html`, copy a whole `<section class="camp-section">…</section>` block and add a link to it in `.camp-jump`.
- **Add a story chapter:** in `about.html`, copy a whole `<article class="story-row">…</article>` block.
- **Change the mobile layout:** each section in `styles.css` ends with `@media (max-width: 700px)` rules for phones.

## Adding images

Keep images small so the site loads fast and the repo stays light:

- Save photos as **WebP** (or JPEG) no wider than about 1600px.
- Small icons/logos only need to be 2× the size they're shown at.
- Use simple names without spaces, e.g. `images/coach-sam.webp`.

Free tool: <https://squoosh.app> – drop in an image, choose WebP, resize, download.

## Fixing problems

1. Open the page in Chrome/Edge/Firefox and press **F12** → **Console**. Red errors show the file and line.
2. Right-click an element → **Inspect** to see which CSS rules apply to it and where they are in `styles.css`.
3. Each feature in `script.js` only runs on pages that have its HTML, so an error usually means a class
   name or `id` was renamed in the HTML but not in the JS/CSS (or the other way round).

## Staff login (admin + coaches)

One login page, `coach-login.html`, for everyone. The server decides what each person may do:

| Login | Opens | Can do |
| --- | --- | --- |
| Admin | `dashboard.html` | Edit page text, coach cards and FAQ; add/remove logins; see every coach's sessions |
| Coach | `coach-sessions.html` | Add, edit and remove their own sessions; change their own password |

### Setting it up on the host (once)

1. Copy `api/config.example.php` to `api/config.php` and put your own long secret phrase in `setup_code`.
2. Upload the whole site, including `api/`, `data/` and their hidden `.htaccess` files. Needs PHP 8.0+ and `https://`.
3. Open `setup.html` on the live site, enter the setup code and create your admin account. Setup then switches itself off.
4. Sign in and add the coaches under **Staff logins**.
5. Check that `https://your-site/data/users.json` shows **Forbidden**. If it shows text, the host ignores
   `.htaccess`: move the data outside the public folder with `data_dir` in `api/config.php`.

### Good to know

- Everything is saved in `data/` **on the host**. When you upload a new version of the site, don't delete or
  replace that folder. It is not in git, so download a copy now and then as a backup.
- `data/backups/` keeps the last 30 versions of the website content.
- After 5 wrong passwords a login is blocked for 15 minutes.
- To try it on your own computer: `C:\xampp\php\php.exe -S localhost:8000` in this folder, then open
  <http://localhost:8000/>. Live Server and double-clicking a file don't run PHP, so login won't work there.
