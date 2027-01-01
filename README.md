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
| `coach-login.html` | Coach login (demo login, see below) |
| `dashboard.html` | Coach dashboard: add/edit/remove coaches, FAQ, page text (signed-in coaches only) |
| `camps.html` | Camps page (winter, Easter and summer camps) |
| `membership.html` | Membership page |
| `coaching.html` | Not used (empty, not linked from any page) |
| `styles.css` | All styling for every page. Table of contents at the top |
| `script.js` | All interactive features. **Settings at the top** (contact email, FAQ questions) |
| `images/` | All images, in WebP format |

## Common edits

- **Change site colours:** `styles.css` → section 1 "Colours & settings" (`--gold`, `--cream`, …).
- **Change FAQ questions:** `script.js` → `POPULAR_QUESTIONS` at the top.
- **Change the contact email:** `script.js` → `CONTACT_EMAIL`, and the email link in `contact.html`.
- **Change the menu, header or footer:** they are copied into every page, so edit all four `.html` files.
- **Add a coach:** add an entry to `COACHES` in the Settings at the top of `script.js` (or use the coach dashboard).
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

## Coach login (demo)

- Log in at `coach-login.html` with **coach@goshenxballerz.co.uk** / **Goshen2026**
  (change it in `script.js` → `DEMO_LOGIN`).
- The dashboard lets you add, edit, reorder and remove coaches, edit the FAQ questions,
  and open any page in edit mode (click text, then **Save**). A "Coach mode" bar appears
  bottom-left on every page while signed in.
- **Demo only:** the password is visible in `script.js`, and all changes are saved in the
  browser (localStorage), so only that browser sees them. Going live needs a real server-side
  login and storage (e.g. PHP + a database).
