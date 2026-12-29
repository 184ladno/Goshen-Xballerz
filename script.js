/* =====================================================================
   GOSHEN XBALLERZ – SITE SCRIPT (loaded by every page)
   ---------------------------------------------------------------------
   Every feature below checks whether its HTML exists on the current page
   before doing anything, so one file can serve all pages safely.

   CONTENTS (search for the "----------" headings):
     0. Settings            ← the things you are most likely to edit
     1. Player pop-up        (home page)
     2. Feature scroll section (home page)
     3. Scrolling behaviour  (every page)
     4. FAQ widget           (every page)
     5. Contact form         (contact page)
     6. Compact sticky header (every page)
     7. Coach profile pop-ups (coaches page)
     8. Phone menu           (every page)
     9. Coach login form     (coach login page – demo login, see DEMO_LOGIN)
     10. Coach cards         (coaches page – built from COACHES)
     11. Page text editor    (every page, signed-in coaches only)
     12. Coach bar           (every page, signed-in coaches only)
     13. Coach dashboard     (dashboard.html)

   Tip: if something stops working, open the browser's developer tools
   (F12 → Console). Errors there show the line number in this file.
   ===================================================================== */


/* ---------- 0. Settings ---------- */

// Address the contact form sends enquiries to.
// (Also update the email link shown on contact.html.)
const CONTACT_EMAIL = "info@goshenxballerz.co.uk";

// Popular questions shown in the FAQ pop-up on every page.
// Add or remove { question, answer } lines as needed.
const POPULAR_QUESTIONS = [
	{ question: "[Question]", answer: "[Answer]" },
	{ question: "[Question]", answer: "[Answer]" },
	{ question: "[Question]", answer: "[Answer]" },
	{ question: "[Question]", answer: "[Answer]" },
	{ question: "[Question]", answer: "[Answer]" },
];

// "Have a question?" speech bubble beside the FAQ button (milliseconds).
const HINT_FIRST_DELAY = 5000;   // first appearance after the page loads
const HINT_VISIBLE_FOR = 5000;   // how long it stays on screen
const HINT_REPEAT_EVERY = 20000; // time between appearances

// Coaches shown on coaches.html (in this order). Coaches added, edited or
// removed in the dashboard replace this list in that browser.
// photo: "" shows the placeholder, or e.g. "images/gareth.webp".
const COACHES = [
	{
		name: "Gareth", role: "HEAD COACH / FOUNDER", photo: "",
		bio: "[Short bio: one or two lines about Gareth.]",
		tags: ["[Specialism]", "[Specialism]"],
		profile: "[Longer bio for the pop-up: Gareth's background, why he started Goshen XBallerz and his coaching philosophy.]",
		qualifications: ["[Qualification]", "[Qualification]"],
		experience: ["[Experience]", "[Experience]"],
	},
	...[1, 2, 3].map(() => ({
		name: "[Coach name]", role: "[ROLE]", photo: "",
		bio: "[Short bio: background and what they focus on in sessions.]",
		tags: ["[Specialism]", "[Specialism]"],
		profile: "[Longer bio for the pop-up: the coach's background, playing/coaching history and what players can expect from their sessions.]",
		qualifications: ["[Qualification]", "[Qualification]"],
		experience: ["[Experience]", "[Experience]"],
	})),
];

// DEMO coach login. This is NOT secure: anyone can read it in this file.
// Swap it for a real login (server + database) before going live.
const DEMO_LOGIN = { email: "coach@goshenxballerz.co.uk", password: "Goshen2026" };

// Pages whose text can be edited from the dashboard.
const EDITABLE_PAGES = [
	{ file: "index.html", name: "Home" },
	{ file: "about.html", name: "About" },
	{ file: "coaches.html", name: "Coaches" },
	{ file: "membership.html", name: "Membership" },
	{ file: "camps.html", name: "Camps" },
	{ file: "contact.html", name: "Contact" },
];


/* ---------- Saved data (coach login + website edits) ----------
   DEMO ONLY: everything is saved in this browser (localStorage), so
   changes are only seen on this computer/browser. A live site would
   send them to a server instead. */
const SESSION_KEY = "gx-coach-session";
const DATA_KEY = "gx-site-data";

function readStorage(storage, key) {
	try { return storage.getItem(key); } catch { return null; }
}
function isCoachSignedIn() {
	return readStorage(sessionStorage, SESSION_KEY) === "1" || readStorage(localStorage, SESSION_KEY) === "1";
}
function signCoachIn(remember) {
	try { (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, "1"); } catch { /* storage blocked */ }
}
function signCoachOut() {
	try { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); } catch { /* storage blocked */ }
	window.location.href = "coach-login.html";
}
function loadSiteData() {
	try { return JSON.parse(localStorage.getItem(DATA_KEY)) || {}; } catch { return {}; }
}
function saveSiteData(data) {
	try {
		localStorage.setItem(DATA_KEY, JSON.stringify(data));
		return true;
	} catch {
		alert("Sorry, the changes could not be saved. The browser's storage may be full (try smaller photos) or blocked.");
		return false;
	}
}
function getCoaches() {
	const saved = loadSiteData().coaches;
	return Array.isArray(saved) ? saved : COACHES;
}
function getFaq() {
	const saved = loadSiteData().faq;
	return Array.isArray(saved) ? saved : POPULAR_QUESTIONS;
}
function currentPageFile() {
	return location.pathname.split("/").pop() || "index.html";
}
// Makes text safe to put inside HTML (so "<" in a bio can't break the page).
function escapeHtml(text) {
	return String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}


/* ---------- Small helper used by several pop-ups ----------
   Lets a <dialog> close when the visitor clicks the dark area around it. */
function closeOnBackdropClick(dialog) {
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});
}


/* ---------- 1. Player pop-up (home page) ----------
   Clicking the big player image opens #player-dialog. */
function initPlayerDialog() {
	// The player (.hero-player) opens the pop-up named in its aria-controls
	// attribute. (The founder is a plain link down to the coaches section.)
	document.querySelectorAll(".hero-player").forEach((trigger) => {
		const dialog = document.getElementById(trigger.getAttribute("aria-controls"));
		if (!dialog) return;

		trigger.addEventListener("click", () => dialog.showModal());
		dialog.querySelector(".player-dialog-close").addEventListener("click", () => dialog.close());
		closeOnBackdropClick(dialog);
	});
}


/* ---------- 2. Feature scroll section (home page) ----------
   The right-hand .feature-copy articles in index.html are the single
   source of truth: to change the text/images, edit those articles only.
   Each article's .feature-summary is copied into the sticky left panel,
   and the step nearest the middle of the screen becomes "active". */
function initFeatureShowcase(section) {
	const articles = [...section.querySelectorAll(".feature-copy[data-feature]")];
	const stage = section.querySelector(".feature-description-stage");
	const progress = section.querySelector(".feature-progress");
	if (!articles.length || !stage) return;

	// Build one left-hand panel (and one numbered progress dot) per article.
	const panels = articles.map((article, index) => {
		const panel = document.createElement("article");
		panel.className = "feature-description-panel";
		panel.dataset.description = article.dataset.feature;

		const label = article.querySelector(".feature-number");
		if (label) panel.append(label.cloneNode(true));

		const summary = article.querySelector(".feature-summary");
		if (summary) panel.append(...[...summary.children].map((child) => child.cloneNode(true)));
		panel.classList.toggle("has-image", Boolean(panel.querySelector(".feature-image")));

		stage.append(panel);

		if (progress) {
			const dot = document.createElement("li");
			dot.dataset.step = article.dataset.feature;
			dot.textContent = String(index + 1).padStart(2, "0"); // 01, 02, 03…
			progress.append(dot);
		}
		return panel;
	});
	const dots = progress ? [...progress.children] : [];

	// Highlight one step (by its data-feature name) everywhere at once.
	let activeName = null;
	function setActive(name) {
		if (name === activeName) return;
		activeName = name;
		articles.forEach((el) => el.classList.toggle("is-active", el.dataset.feature === name));
		panels.forEach((el) => {
			const isActive = el.dataset.description === name;
			el.classList.toggle("is-active", isActive);
			el.setAttribute("aria-hidden", String(!isActive));
		});
		dots.forEach((el) => el.classList.toggle("is-active", el.dataset.step === name));
	}

	setActive(articles[0].dataset.feature);

	if (!("IntersectionObserver" in window)) return; // very old browsers: first step stays active

	// Active step = the last article whose top edge has passed the middle of the screen.
	function updateActive() {
		const centre = window.innerHeight / 2;
		let current = articles[0];
		articles.forEach((article) => {
			if (article.getBoundingClientRect().top <= centre) current = article;
		});
		setActive(current.dataset.feature);
	}

	// Re-check when an article moves through the middle band of the screen,
	// or when the whole list enters/leaves the screen (jumps, reloads mid-page).
	const bandThresholds = Array.from({ length: 21 }, (_, i) => i / 20);
	const bandObserver = new IntersectionObserver(updateActive, { rootMargin: "-40% 0px -40% 0px", threshold: bandThresholds });
	articles.forEach((article) => bandObserver.observe(article));

	const listObserver = new IntersectionObserver(updateActive, { threshold: [0, 0.25, 0.5, 0.75, 1] });
	listObserver.observe(section.querySelector(".feature-list"));
}


/* ---------- 3. Scrolling behaviour (every page) ----------
   - Reloading a page always starts at the top.
   - In-page links (e.g. "Read reviews" → #reviews) scroll smoothly
     without adding #reviews to the address bar.
   - A link from another page to a section (e.g. index.html#reviews)
     still jumps straight to it. */
function initScrolling() {
	if ("scrollRestoration" in history) history.scrollRestoration = "manual";

	const navigationEntry = performance.getEntriesByType("navigation")[0];
	if (navigationEntry && navigationEntry.type === "reload") {
		if (location.hash) history.replaceState(null, "", location.pathname + location.search);
		window.addEventListener("load", () => window.scrollTo(0, 0));
	}

	document.querySelectorAll('a[href^="#"]').forEach((link) => {
		link.addEventListener("click", (event) => {
			const target = document.getElementById(link.getAttribute("href").slice(1));
			if (!target) return;
			event.preventDefault();
			target.scrollIntoView(); // smooth via CSS scroll-behavior (respects reduced motion)
		});
	});
}


/* ---------- 4. FAQ widget (every page) ----------
   Adds the round avatar button in the bottom-right corner. Clicking it
   opens a pop-up listing POPULAR_QUESTIONS (see Settings at the top).
   All of its HTML is created here, so it doesn't appear in the .html files. */
function initFaqWidget() {
	const widget = document.createElement("div");
	widget.className = "faq-widget";

	const items = getFaq().map(({ question, answer }) => `
		<details class="faq-item">
			<summary>
				<span class="faq-question">${escapeHtml(question)}</span>
				<span class="faq-icon" aria-hidden="true"></span>
			</summary>
			<div class="faq-answer"><p>${escapeHtml(answer)}</p></div>
		</details>`).join("");

	widget.innerHTML = `
		<div class="faq-popup" id="faq-popup" role="dialog" aria-labelledby="faq-popup-title" hidden>
			<div class="faq-popup-header">
				<p class="faq-popup-label">FAQ</p>
				<h2 id="faq-popup-title">Popular questions</h2>
				<button type="button" class="faq-popup-close" aria-label="Close popular questions">&times;</button>
			</div>
			<div class="faq-popup-body">
				<div class="faq-list">${items}</div>
			</div>
			<a class="faq-popup-contact" href="contact.html">Need more information? <span>Contact us</span></a>
		</div>
		<p class="faq-widget-hint" aria-hidden="true">Have a question?</p>
		<button type="button" class="faq-widget-button" aria-label="Popular questions" aria-expanded="false" aria-controls="faq-popup"></button>`;

	document.body.append(widget);

	const button = widget.querySelector(".faq-widget-button");
	const popup = widget.querySelector(".faq-popup");
	const close = widget.querySelector(".faq-popup-close");
	const hint = widget.querySelector(".faq-widget-hint");

	function setOpen(open) {
		popup.hidden = !open;
		button.setAttribute("aria-expanded", String(open));
		widget.classList.toggle("is-open", open);
		if (open) close.focus();
	}

	// "Have a question?" bubble: pops up now and then until the button is clicked.
	let hintDismissed = false;
	let hintInterval;
	const hintTimers = [];

	function showHint() {
		if (hintDismissed || !popup.hidden) return;
		hint.classList.add("is-visible");
		hintTimers.push(setTimeout(() => hint.classList.remove("is-visible"), HINT_VISIBLE_FOR));
	}

	function dismissHint() {
		hintDismissed = true;
		hintTimers.forEach(clearTimeout);
		clearInterval(hintInterval);
		hint.classList.remove("is-visible");
	}

	hintTimers.push(setTimeout(() => {
		showHint();
		hintInterval = setInterval(showHint, HINT_REPEAT_EVERY);
	}, HINT_FIRST_DELAY));

	// Open / close: the button toggles, × closes, Esc closes, clicking elsewhere closes.
	button.addEventListener("click", () => {
		dismissHint();
		setOpen(popup.hidden);
	});
	close.addEventListener("click", () => {
		setOpen(false);
		button.focus();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && !popup.hidden) {
			setOpen(false);
			button.focus();
		}
	});
	document.addEventListener("click", (event) => {
		if (!popup.hidden && !widget.contains(event.target)) setOpen(false);
	});
}


/* ---------- 5. Contact form (contact page only) ----------
   Checks the fields, then sends them to proccess.php, which emails the
   enquiry. The page stays put and shows a message when it is sent. */
function initContactForm() {
	const contactForm = document.querySelector("#contact-form");
	if (!contactForm) return;

	const status = contactForm.querySelector(".form-status");
	const submitButton = contactForm.querySelector('[type="submit"]');
	const fields = [...contactForm.querySelectorAll("input:not([name='website']), select, textarea")];

	function showStatus(message, success) {
		status.textContent = message;
		status.classList.toggle("is-success", success);
	}

	// Result after a no-JavaScript submit (proccess.php redirects back with ?sent=1 or 0)
	const sent = new URLSearchParams(location.search).get("sent");
	if (sent === "1") showStatus("Thanks, your message has been sent. We'll get back to you soon.", true);
	if (sent === "0") showStatus("Sorry, your message could not be sent. Please call or email us instead.", false);

	contactForm.addEventListener("submit", async (event) => {
		event.preventDefault();

		let firstInvalid = null;

		fields.forEach((field) => {
			const valid = field.checkValidity() && field.value.trim() !== "";
			field.setAttribute("aria-invalid", String(!valid));
			if (!valid && !firstInvalid) firstInvalid = field;
		});

		if (firstInvalid) {
			const label = contactForm.querySelector(`label[for="${firstInvalid.id}"]`);
			showStatus(`Please check the "${label ? label.textContent : "highlighted"}" field.`, false);
			firstInvalid.focus();
			return;
		}

		submitButton.disabled = true;
		showStatus("Sending...", true);

		try {
			const response = await fetch(contactForm.action, {
				method: "POST",
				body: new FormData(contactForm),
				headers: { Accept: "application/json" },
			});
			const result = await response.json();
			showStatus(result.message, Boolean(result.ok));
			if (result.ok) {
				contactForm.reset();
				fields.forEach((field) => field.removeAttribute("aria-invalid"));
			}
		} catch {
			showStatus("Sorry, your message could not be sent. Please call or email us instead.", false);
		} finally {
			submitButton.disabled = false;
		}
	});

	// Remove the red error outline as soon as a field becomes valid.
	contactForm.addEventListener("input", (event) => {
		if (event.target.getAttribute("aria-invalid") === "true" && event.target.checkValidity()) {
			event.target.setAttribute("aria-invalid", "false");
		}
	});
}


/* ---------- 6. Compact sticky header (every page) ----------
   Once the full header scrolls out of view, a slim bar with the logo and
   name slides in at the top. It copies the logo and name from the main
   header, so there's nothing to edit here. Clicking it goes home. */
function initMiniHeader() {
	const header = document.querySelector(".header");
	if (!header) return;

	const logo = header.querySelector(".logo");
	const title = header.querySelector(".site-title");

	const bar = document.createElement("a");
	bar.className = "mini-header";
	bar.href = "index.html";
	bar.setAttribute("aria-label", "Goshen XBallerz home");
	bar.tabIndex = -1; // can't be tabbed to while hidden
	bar.innerHTML = `
		<img class="mini-header-logo" src="${logo ? logo.getAttribute("src") : ""}" alt="">
		<span class="mini-header-name">${title ? title.textContent : "GOSHEN XBALLERZ"}</span>`;
	document.body.prepend(bar);

	let shown = null;
	function update() {
		const show = header.getBoundingClientRect().bottom <= 0;
		if (show === shown) return;
		shown = show;
		bar.classList.toggle("is-visible", show);
		bar.tabIndex = show ? 0 : -1;
		bar.setAttribute("aria-hidden", String(!show));
	}

	window.addEventListener("scroll", update, { passive: true });
	window.addEventListener("resize", update);
	update();
}


/* ---------- 7. Coach profile pop-ups (coaches page) ----------
   Clicking a coach card opens ONE shared pop-up (#coach-dialog) and fills
   it with that card's photo, role, name and hidden .team-profile content.
   To change a coach's pop-up text, edit their .team-profile in coaches.html. */
function initCoachDialogs() {
	const dialog = document.querySelector("#coach-dialog");
	if (!dialog) return;

	const dialogPhoto = dialog.querySelector(".coach-dialog-photo");
	const dialogRole = dialog.querySelector(".coach-dialog-role");
	const dialogName = dialog.querySelector("#coach-dialog-title");
	const dialogProfile = dialog.querySelector(".coach-dialog-profile");
	let lastButton = null;

	// Copy the children of `source` into `target` (or empty it if there's no source).
	const copyInto = (target, source) =>
		target.replaceChildren(...(source ? [...source.children].map((el) => el.cloneNode(true)) : []));

	function openCoach(card) {
		copyInto(dialogPhoto, card.querySelector(".team-photo"));
		dialogRole.textContent = card.querySelector(".team-copy .feature-eyebrow")?.textContent || "";
		dialogName.textContent = card.querySelector(".team-copy h3")?.textContent || "";
		copyInto(dialogProfile, card.querySelector(".team-profile"));
		lastButton = card.querySelector(".team-profile-button");
		dialog.showModal();
	}

	document.querySelectorAll(".team-card").forEach((card) => {
		card.addEventListener("click", () => openCoach(card));
	});

	dialog.querySelector(".player-dialog-close").addEventListener("click", () => dialog.close());
	closeOnBackdropClick(dialog);
	// Return keyboard focus to the card's button after closing.
	dialog.addEventListener("close", () => {
		if (lastButton) lastButton.focus();
	});
}


/* ---------- 8. Phone menu (every page) ----------
   Adds a menu (☰) button to the header. On phones the page links are
   hidden behind it and open as a drop-down; Membership is added to the
   drop-down too. On larger screens the button is hidden by the CSS. */
function initPhoneMenu() {
	const header = document.querySelector(".header");
	const nav = header && header.querySelector("nav");
	const list = nav && nav.querySelector("ul");
	if (!header || !nav || !list) return;

	nav.id = nav.id || "main-menu";

	// Membership link inside the drop-down (copied from the header button)
	const membership = header.querySelector('.header-actions a[href="membership.html"]');
	if (membership) {
		const item = document.createElement("li");
		item.className = "nav-membership";
		item.innerHTML = '<a href="membership.html">MEMBERSHIP</a>';
		list.append(item);
	}
	// Book Coaching link inside the drop-down too (the header button is hidden on phones)
	const book = header.querySelector(".header-actions a.header-button-primary");
	if (book) {
		const item = document.createElement("li");
		item.className = "nav-membership";
		item.innerHTML = `<a href="${book.getAttribute("href")}">BOOK COACHING</a>`;
		list.append(item);
	}

	const toggle = document.createElement("button");
	toggle.type = "button";
	toggle.className = "menu-toggle";
	toggle.setAttribute("aria-label", "Open menu");
	toggle.setAttribute("aria-expanded", "false");
	toggle.setAttribute("aria-controls", nav.id);
	toggle.innerHTML = "<span></span><span></span><span></span>";
	header.append(toggle);

	function setOpen(open) {
		header.classList.toggle("is-menu-open", open);
		toggle.setAttribute("aria-expanded", String(open));
		toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
	}

	toggle.addEventListener("click", () => setOpen(!header.classList.contains("is-menu-open")));
	nav.addEventListener("click", (event) => {
		if (event.target.closest("a")) setOpen(false);
	});
	document.addEventListener("click", (event) => {
		if (!header.contains(event.target)) setOpen(false);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && header.classList.contains("is-menu-open")) {
			setOpen(false);
			toggle.focus();
		}
	});
	// Close it if the screen gets wider than a phone (e.g. rotating a tablet)
	window.matchMedia("(min-width: 701px)").addEventListener("change", (event) => {
		if (event.matches) setOpen(false);
	});
}


/* ---------- 9. Coach login form (coach login page) ----------
   Checks the email + password against DEMO_LOGIN (see Settings) and, if
   they match, opens the dashboard. "Remember me" keeps the coach signed
   in after the browser is closed. The Show/Hide button toggles the
   password visibility. */
function initCoachLogin() {
	const form = document.querySelector("#login-form");
	if (!form) return;

	// Already signed in? Go straight to the dashboard.
	if (isCoachSignedIn()) {
		window.location.replace("dashboard.html");
		return;
	}

	const email = form.querySelector("#login-email");
	const password = form.querySelector("#login-password");
	const remember = form.querySelector('[name="remember"]');
	const showButton = form.querySelector(".login-show");
	const status = form.querySelector(".login-status");

	showButton.addEventListener("click", () => {
		const show = password.type === "password";
		password.type = show ? "text" : "password";
		showButton.textContent = show ? "Hide" : "Show";
		showButton.setAttribute("aria-pressed", String(show));
		password.focus();
	});

	function setStatus(message, isInfo) {
		status.textContent = message;
		status.classList.toggle("is-info", isInfo);
	}

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const emailOk = email.value.trim() !== "" && email.checkValidity();
		const passwordOk = password.value !== "";
		email.setAttribute("aria-invalid", String(!emailOk));
		password.setAttribute("aria-invalid", String(!passwordOk));

		if (!emailOk) {
			setStatus("Please enter the email address you use with Goshen XBallerz.", false);
			email.focus();
			return;
		}
		if (!passwordOk) {
			setStatus("Please enter your password.", false);
			password.focus();
			return;
		}

		const matches = email.value.trim().toLowerCase() === DEMO_LOGIN.email.toLowerCase()
			&& password.value === DEMO_LOGIN.password;
		if (!matches) {
			email.setAttribute("aria-invalid", "true");
			password.setAttribute("aria-invalid", "true");
			setStatus("That email or password isn't right. Please try again.", false);
			password.select();
			return;
		}

		signCoachIn(remember && remember.checked);
		setStatus("Signed in. Opening your dashboard...", true);
		window.location.href = "dashboard.html";
	});

	form.addEventListener("input", (event) => {
		if (event.target.getAttribute("aria-invalid") === "true") {
			event.target.setAttribute("aria-invalid", "false");
		}
	});
}


/* ---------- 10. Coach cards (coaches page) ----------
   Builds the coach cards in .team-list from COACHES (see Settings), or
   from the list saved in the dashboard. Runs before section 7 so the
   pop-ups work on the new cards. */
const PERSON_ICON = '<svg viewBox="0 0 24 24" focusable="false"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2.2c-4.4 0-8 2.3-8 5.2V21h16v-1.6c0-2.9-3.6-5.2-8-5.2z"/></svg>';

function coachPhotoHtml(coach) {
	if (coach.photo) return `<img src="${escapeHtml(coach.photo)}" alt="Photo of ${escapeHtml(coach.name)}">`;
	return `<div class="media-placeholder" aria-hidden="true">${PERSON_ICON}<span>Coach photo</span></div>`;
}

function coachCardHtml(coach) {
	const list = (items) => (items || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
	const detail = (title, items) => items && items.length
		? `<div class="coach-detail"><h3>${title}</h3><ul>${list(items)}</ul></div>` : "";
	const details = detail("Qualifications", coach.qualifications) + detail("Experience", coach.experience);
	return `
		<li class="team-card">
			<figure class="team-photo">${coachPhotoHtml(coach)}</figure>
			<div class="team-copy">
				<p class="feature-eyebrow">${escapeHtml(coach.role)}</p>
				<h3>${escapeHtml(coach.name)}</h3>
				${coach.bio ? `<p>${escapeHtml(coach.bio)}</p>` : ""}
				${coach.tags && coach.tags.length ? `<ul class="team-tags" aria-label="Specialisms">${list(coach.tags)}</ul>` : ""}
				<button class="team-profile-button" type="button" aria-haspopup="dialog">View profile<span aria-hidden="true">+</span></button>
			</div>
			<div class="team-profile" hidden>
				${coach.profile ? `<p>${escapeHtml(coach.profile)}</p>` : ""}
				${details ? `<div class="coach-details">${details}</div>` : ""}
			</div>
		</li>`;
}

function initCoachList() {
	const list = document.querySelector(".team-list");
	if (!list) return;
	list.innerHTML = getCoaches().map(coachCardHtml).join("");
}


/* ---------- 11. Page text editor (every page, coaches only) ----------
   Text on a page (headings, paragraphs, list items, quotes) gets a
   number in page order. Edits are saved under that number together with
   the original text, and only re-applied while the original still
   matches, so changing the .html files later can't put text in the
   wrong place. Header, footer, forms, pop-ups and the coach cards are
   left out (coach cards are edited in the dashboard). */
const EDITABLE_TAGS = "h1, h2, h3, h4, p, li, blockquote, figcaption";
const EDIT_SKIP = "header, footer, nav, form, dialog, button, .faq-widget, .mini-header, .coach-bar, .team-list, .feature-description-stage, .feature-progress, .media-placeholder, .coach-photo-placeholder, [aria-hidden='true']";

let pageEditables = [];   // the editable elements, in page order
let pageOriginals = [];   // their HTML as written in the .html file

function applyPageEdits() {
	if (document.body.classList.contains("dashboard-body") || document.querySelector("#login-form")) return;

	const candidates = [...document.querySelectorAll(EDITABLE_TAGS)].filter((el) => !el.closest(EDIT_SKIP));
	// Keep only the innermost ones (e.g. the <p> inside an <li>, not both).
	pageEditables = candidates.filter((el) => !candidates.some((other) => other !== el && el.contains(other)));
	pageOriginals = pageEditables.map((el) => el.innerHTML);

	const edits = (loadSiteData().pages || {})[currentPageFile()] || {};
	pageEditables.forEach((el, index) => {
		const edit = edits[index];
		if (edit && edit.orig === pageOriginals[index]) el.innerHTML = edit.html;
	});
}

function countPageEdits(file) {
	return Object.keys((loadSiteData().pages || {})[file] || {}).length;
}

function startPageEditing(bar) {
	document.body.classList.add("is-editing");
	pageEditables.forEach((el) => {
		el.contentEditable = "true";
		el.spellcheck = true;
	});
	bar.classList.add("is-editing");
	if (pageEditables[0]) pageEditables[0].focus();

	// Don't follow links while editing; paste as plain text only.
	document.addEventListener("click", (event) => {
		if (event.target.closest("[contenteditable='true']") && event.target.closest("a")) event.preventDefault();
	}, true);
	document.addEventListener("paste", (event) => {
		if (!event.target.closest || !event.target.closest("[contenteditable='true']")) return;
		event.preventDefault();
		document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
	});
}

function savePageEdits() {
	const data = loadSiteData();
	data.pages = data.pages || {};
	const edits = {};
	pageEditables.forEach((el, index) => {
		if (el.innerHTML !== pageOriginals[index]) edits[index] = { orig: pageOriginals[index], html: el.innerHTML };
	});
	if (Object.keys(edits).length) data.pages[currentPageFile()] = edits;
	else delete data.pages[currentPageFile()];
	return saveSiteData(data);
}

function resetPageEdits(file) {
	const data = loadSiteData();
	if (data.pages) delete data.pages[file];
	saveSiteData(data);
}


/* ---------- 12. Coach bar (every page, coaches only) ----------
   When a coach is signed in, a small bar at the bottom-left offers
   "Edit page text", "Dashboard" and "Log out". Opening a page with
   ?edit=1 (the dashboard's "Edit text" links) starts editing straight away. */
function initCoachBar() {
	if (!isCoachSignedIn() || document.body.classList.contains("dashboard-body") || document.querySelector("#login-form")) return;

	const canEdit = pageEditables.length > 0;
	const bar = document.createElement("div");
	bar.className = "coach-bar";
	bar.setAttribute("role", "region");
	bar.setAttribute("aria-label", "Coach tools");
	bar.innerHTML = `
		<span class="coach-bar-label">COACH MODE</span>
		<div class="coach-bar-view">
			${canEdit ? '<button type="button" class="coach-bar-button coach-bar-primary" data-action="edit">Edit page text</button>' : ""}
			<a class="coach-bar-button" href="dashboard.html">Dashboard</a>
			<button type="button" class="coach-bar-button" data-action="logout">Log out</button>
		</div>
		<div class="coach-bar-edit">
			<span class="coach-bar-hint">Click any text to change it</span>
			<button type="button" class="coach-bar-button coach-bar-primary" data-action="save">Save</button>
			<button type="button" class="coach-bar-button" data-action="cancel">Cancel</button>
			<button type="button" class="coach-bar-button coach-bar-danger" data-action="reset">Restore original</button>
		</div>`;
	document.body.append(bar);

	bar.addEventListener("click", (event) => {
		const action = event.target.closest("[data-action]")?.dataset.action;
		if (action === "edit") startPageEditing(bar);
		if (action === "logout") signCoachOut();
		if (action === "save" && savePageEdits()) location.reload();
		if (action === "cancel") location.reload();
		if (action === "reset" && confirm("Put all the text on this page back to the original? Your edits to this page will be removed.")) {
			resetPageEdits(currentPageFile());
			location.reload();
		}
	});

	const params = new URLSearchParams(location.search);
	if (params.get("edit") === "1") {
		history.replaceState(null, "", location.pathname);
		if (canEdit) startPageEditing(bar);
	}
}


/* ---------- 13. Coach dashboard (dashboard.html) ----------
   Add / edit / reorder / remove coaches, edit the FAQ questions, open
   any page in edit mode, and reset everything. */
function initDashboard() {
	if (!document.body.classList.contains("dashboard-body")) return;
	if (!isCoachSignedIn()) {
		window.location.replace("coach-login.html");
		return;
	}

	document.querySelectorAll("[data-sign-out]").forEach((button) => button.addEventListener("click", signCoachOut));
	document.querySelector("#dash-reset-all").addEventListener("click", () => {
		if (!confirm("Reset the whole website to the original version? All coaches, FAQ and text changes will be lost.")) return;
		try { localStorage.removeItem(DATA_KEY); } catch { /* storage blocked */ }
		renderCoaches();
		renderFaq();
		renderPages();
	});

	/* --- Coaches --- */
	const coachList = document.querySelector("#coach-admin-list");
	const dialog = document.querySelector("#coach-form-dialog");
	const form = document.querySelector("#coach-form");
	const formTitle = document.querySelector("#coach-form-title");
	const photoInput = form.querySelector("#cf-photo");
	const photoPreview = form.querySelector(".dash-photo-preview");
	const photoRemove = form.querySelector("#cf-photo-remove");
	const formStatus = form.querySelector(".login-status");
	let editingIndex = -1;  // -1 = adding a new coach
	let photo = "";

	const lines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);
	const commas = (text) => text.split(",").map((item) => item.trim()).filter(Boolean);

	function saveCoaches(coaches) {
		const data = loadSiteData();
		data.coaches = coaches;
		return saveSiteData(data);
	}

	function renderCoaches() {
		const coaches = getCoaches();
		document.querySelector("#coach-count").textContent = `${coaches.length} coach${coaches.length === 1 ? "" : "es"}`;
		if (!coaches.length) {
			coachList.innerHTML = '<li class="dash-empty">No coaches yet. Use “Add coach” to add one.</li>';
			return;
		}
		coachList.innerHTML = coaches.map((coach, index) => `
			<li class="dash-coach">
				<div class="dash-coach-photo">${coachPhotoHtml(coach)}</div>
				<div class="dash-coach-text">
					<p class="dash-coach-role">${escapeHtml(coach.role) || "No role"}</p>
					<p class="dash-coach-name">${escapeHtml(coach.name)}</p>
				</div>
				<div class="dash-coach-actions">
					<button type="button" class="dash-icon-button" data-move="-1" data-index="${index}" aria-label="Move ${escapeHtml(coach.name)} up" ${index === 0 ? "disabled" : ""}>&uarr;</button>
					<button type="button" class="dash-icon-button" data-move="1" data-index="${index}" aria-label="Move ${escapeHtml(coach.name)} down" ${index === coaches.length - 1 ? "disabled" : ""}>&darr;</button>
					<button type="button" class="dash-button dash-button-small" data-edit="${index}">Edit</button>
					<button type="button" class="dash-button dash-button-small dash-button-danger" data-remove="${index}">Remove</button>
				</div>
			</li>`).join("");
	}

	function setPhoto(value) {
		photo = value;
		photoPreview.innerHTML = coachPhotoHtml({ photo, name: form.elements.name.value });
		photoRemove.hidden = !photo;
	}

	function openCoachForm(index) {
		editingIndex = index;
		const coach = index >= 0 ? getCoaches()[index] : {};
		formTitle.textContent = index >= 0 ? `Edit ${coach.name}` : "Add a coach";
		form.elements.name.value = coach.name || "";
		form.elements.role.value = coach.role || "";
		form.elements.bio.value = coach.bio || "";
		form.elements.tags.value = (coach.tags || []).join(", ");
		form.elements.profile.value = coach.profile || "";
		form.elements.qualifications.value = (coach.qualifications || []).join("\n");
		form.elements.experience.value = (coach.experience || []).join("\n");
		photoInput.value = "";
		formStatus.textContent = "";
		form.elements.name.removeAttribute("aria-invalid");
		setPhoto(coach.photo || "");
		dialog.showModal();
		form.elements.name.focus();
	}

	// Shrink uploaded photos so they fit in the browser's storage.
	photoInput.addEventListener("change", () => {
		const file = photoInput.files[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			const img = new Image();
			img.onload = () => {
				const scale = Math.min(1, 600 / Math.max(img.width, img.height));
				const canvas = document.createElement("canvas");
				canvas.width = Math.round(img.width * scale);
				canvas.height = Math.round(img.height * scale);
				canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
				setPhoto(canvas.toDataURL("image/jpeg", 0.82));
			};
			img.onerror = () => { formStatus.textContent = "That file couldn't be read as an image. Please try a JPG, PNG or WebP."; };
			img.src = reader.result;
		};
		reader.readAsDataURL(file);
	});
	photoRemove.addEventListener("click", () => {
		photoInput.value = "";
		setPhoto("");
	});

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const name = form.elements.name.value.trim();
		if (!name) {
			form.elements.name.setAttribute("aria-invalid", "true");
			formStatus.textContent = "Please enter the coach's name.";
			form.elements.name.focus();
			return;
		}
		const coach = {
			name,
			role: form.elements.role.value.trim().toUpperCase(),
			photo,
			bio: form.elements.bio.value.trim(),
			tags: commas(form.elements.tags.value),
			profile: form.elements.profile.value.trim(),
			qualifications: lines(form.elements.qualifications.value),
			experience: lines(form.elements.experience.value),
		};
		const coaches = [...getCoaches()];
		if (editingIndex >= 0) coaches[editingIndex] = coach;
		else coaches.push(coach);
		if (saveCoaches(coaches)) {
			dialog.close();
			renderCoaches();
		}
	});
	form.querySelector("[data-close]").addEventListener("click", () => dialog.close());
	closeOnBackdropClick(dialog);

	document.querySelector("#coach-add").addEventListener("click", () => openCoachForm(-1));
	coachList.addEventListener("click", (event) => {
		const button = event.target.closest("button");
		if (!button) return;
		const coaches = [...getCoaches()];
		if (button.dataset.edit) openCoachForm(Number(button.dataset.edit));
		if (button.dataset.remove) {
			const index = Number(button.dataset.remove);
			if (!confirm(`Remove ${coaches[index].name} from the website?`)) return;
			coaches.splice(index, 1);
			if (saveCoaches(coaches)) renderCoaches();
		}
		if (button.dataset.move) {
			const from = Number(button.dataset.index);
			const to = from + Number(button.dataset.move);
			[coaches[from], coaches[to]] = [coaches[to], coaches[from]];
			if (saveCoaches(coaches)) renderCoaches();
		}
	});

	/* --- FAQ --- */
	const faqList = document.querySelector("#faq-admin-list");
	const faqStatus = document.querySelector("#faq-status");

	function faqRowHtml({ question, answer }) {
		return `
			<li class="dash-faq">
				<label class="login-field">
					<span class="dash-label">Question</span>
					<input type="text" class="dash-faq-question" value="${escapeHtml(question)}">
				</label>
				<label class="login-field">
					<span class="dash-label">Answer</span>
					<textarea class="dash-faq-answer" rows="2">${escapeHtml(answer)}</textarea>
				</label>
				<button type="button" class="dash-button dash-button-small dash-button-danger" data-faq-remove>Remove</button>
			</li>`;
	}
	function renderFaq() {
		faqList.innerHTML = getFaq().map(faqRowHtml).join("");
		faqStatus.textContent = "";
	}
	document.querySelector("#faq-add").addEventListener("click", () => {
		faqList.insertAdjacentHTML("beforeend", faqRowHtml({ question: "", answer: "" }));
		faqList.lastElementChild.querySelector("input").focus();
	});
	faqList.addEventListener("click", (event) => {
		if (event.target.closest("[data-faq-remove]")) event.target.closest(".dash-faq").remove();
	});
	document.querySelector("#faq-save").addEventListener("click", () => {
		const faq = [...faqList.querySelectorAll(".dash-faq")]
			.map((row) => ({
				question: row.querySelector(".dash-faq-question").value.trim(),
				answer: row.querySelector(".dash-faq-answer").value.trim(),
			}))
			.filter((item) => item.question);
		const data = loadSiteData();
		data.faq = faq;
		if (saveSiteData(data)) {
			renderFaq();
			faqStatus.textContent = "Questions saved. They now show in the FAQ pop-up on every page.";
		}
	});

	/* --- Page text --- */
	const pageList = document.querySelector("#page-admin-list");
	function renderPages() {
		pageList.innerHTML = EDITABLE_PAGES.map(({ file, name }) => {
			const count = countPageEdits(file);
			return `
				<li class="dash-page-row">
					<div>
						<p class="dash-coach-name">${name}</p>
						<p class="dash-page-meta">${count ? `${count} edited text block${count === 1 ? "" : "s"}` : "Original text"}</p>
					</div>
					<div class="dash-coach-actions">
						<a class="dash-button dash-button-small" href="${file}?edit=1">Edit text</a>
						${count ? `<button type="button" class="dash-button dash-button-small dash-button-danger" data-page-reset="${file}">Restore original</button>` : ""}
					</div>
				</li>`;
		}).join("");
	}
	pageList.addEventListener("click", (event) => {
		const button = event.target.closest("[data-page-reset]");
		if (!button || !confirm("Put all the text on this page back to the original?")) return;
		resetPageEdits(button.dataset.pageReset);
		renderPages();
	});

	renderCoaches();
	renderFaq();
	renderPages();
}


/* ---------- Start everything ---------- */
applyPageEdits();   // first, so the sections below copy the edited text
initCoachList();    // before initCoachDialogs, which needs the cards
initPlayerDialog();
document.querySelectorAll(".feature-showcase").forEach(initFeatureShowcase);
initScrolling();
initFaqWidget();
initContactForm();
initMiniHeader();
initCoachDialogs();
initPhoneMenu();
initCoachLogin();
initCoachBar();
initDashboard();
