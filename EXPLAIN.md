# CovoitGo — how the frontend works (cheat sheet for the oral)

The frontend is **plain HTML inside Nunjucks templates**, styled by a **clean modern custom CSS stylesheet**: `public/style.css`.
Pico styles were replaced by a bespoke, professional design system featuring a cohesive color palette, smooth shadows, and modern form controls.

## Files

Every page extends `views/layout.njk` (the shared `<head>` and `<nav>`), and only fills its own `{% block content %}` with a `<main>`. The home page also fills `{% block head %}` (Leaflet CSS) and `{% block scripts %}` (Leaflet + `maps.js`).

| File | Role |
| --- | --- |
| `views/layout.njk` | Shared page skeleton: `<head>`, the `<nav>` bar, and the `title` / `head` / `content` / `scripts` blocks each page fills. |
| `views/home.njk` | Landing page and trips list: title, text, "Publier un trajet", then `#trajets` with a Leaflet map and one `<article data-from data-to>` per trip (`{% for trip in trips %}`), action = request button or status text. The trips are plain objects prepared by `helpers.js`. |
| `views/login.njk` | Login card (`<article>`): form posts to `/login`. Server error shown as `<p role="alert"><strong>…</strong></p>`. |
| `views/signup.njk` | Signup card: form posts to `/signup`. |
| `views/dashboard.njk` | Publish form, then "Mes trajets" with passenger requests and Accepter / Refuser buttons. Trips come prepared by `helpers.js` (labels, counters, `canAccept`). |
| `helpers.js` | Server-side display logic: `formatDate`, `formatPrice` (DH) and `prepareTrips`, which adds labels, seat counters and the public-list action (`owner`/`requested`/`full`/`login`/`request`) to each trip. Views only display. |
| `public/style.css` | Custom, clean, modern CSS stylesheet providing professional typography, card layout, form styling, and responsive navigation. |
| `public/maps.js` | Leaflet map: one pin per city (no route lines), click a pin for its trips; click anywhere to place a radius filter that hides/shows cards by distance. |

## Nunjucks in one paragraph

Nunjucks lets us mix plain HTML with a light templating syntax inside the `.njk` files: `{{ ... }}` writes an escaped value (for example a city name — autoescape is on), `{% if %}` / `{% for %}` / `{% elif %}` run simple display logic, `{% extends %}` + `{% block %}` reuse the shared layout (head + nav live there). The trips themselves are prepared in `helpers.js`, so the templates only loop and print.

The navbar is written directly in `views/layout.njk`, so it appears on every page. It shows the email + Déconnexion form when `user` is set, and Connexion / Inscription otherwise (`{% if user %}` — an undefined variable is simply falsy in Nunjucks, so the login and signup pages, rendered without a `user`, are safe). All trip computations (accepted seats, remaining places, status labels, owner/requester checks) happen in `helpers.js` on the server, so the templates only loop over prepared objects and print values.

## What Pico styles for us (standard tags only)

- `<body><header>` / `<main>` — centred, padded page container with a max-width
- `<header><nav><ul><li><a>` — top bar; `<nav>` is a flex row, lists have no bullets
- `<article>` — a card (background, padding, rounded corners)
- `<article><header>` — card header band
- `<h1>`, `<h2>`, `<h3>`, `<h4>`, `<p>`, `<small>`, `<strong>`, `<a>`, `<ul>` — typography and lists
- `<form>`, `<label>`, `<input>`, `<button type="submit">` — stacked, full-width fields and buttons
- `<a role="button">` — a link that looks like a button

Dark / light theme follows the system setting automatically (`prefers-color-scheme`). No theme code from us.

## Few attributes we do add, and why

| Attribute | Why |
| --- | --- |
| `id="map"` + `style="height: 400px"` on the trips page | Leaflet needs an element with an id and a height, otherwise the map is invisible. |
| `data-from="…" data-to="…"` on each trip `<article>` | `maps.js` reads these to know which cities to place on the map. |
| `role="button"` on big links | Tells the browser/screen reader the link acts as a button; Pico styles it as one. |
| `style="max-width: 480px; margin: 0 auto"` on login/signup `<article>` | Keeps the login card narrow and centred instead of 1000 px wide. |
| `required`, `type="email"`, `minlength="8"`, `min`, `max` | Plain HTML validation done by the browser before submitting. |

## Where validation happens

1. **Browser** (HTML attributes, no JS): `required`, `type="email"`, `minlength="8"` on passwords, `min`/`max` on seats and price, `type="datetime-local"` for the date.
2. **Server** (`server.js`): trims inputs, checks emptiness, password length, matching passwords, date in the future, seats between 1 and 8, price ≥ 0, duplicate email/name. On error it re-renders the same page with an `error` message and keeps what the user typed (`email` / `values`).

## History of this refactor

- Removed 5 custom CSS files (~47 KB) and 2 validation JS files (`login.js`, `signup.js`) that disagreed with the server rules.
- Removed UI that did nothing: "Remember me" checkbox, "Forgot password?" dead link, terms checkbox, misleading password-strength hint.
- The frontend uses Pico CSS (classless build): styling comes from standard HTML tags, not from classes.
- All labels are in French.
- `server.js`, `User.js`, `Trip.js` were **not** changed: URLs and behaviour are identical.
- Migrated the templates from EJS to Nunjucks (`{{ }}`, `{% %}`, shared `layout.njk`); URLs, data and behaviour are identical, only the template syntax changed.
