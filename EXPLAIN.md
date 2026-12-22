# CovoitGo — how the frontend works (cheat sheet for the oral)

The frontend is **plain HTML inside EJS templates**, styled by **Pico CSS (classless build)**: `public/pico.classless.min.css`.
Pico styles standard HTML tags directly, so the HTML contains **no `class` attributes at all**.

## Files

Every page is a **complete standalone HTML file**: it has its own `<head>`, its own `<header><nav>` bar and its own `<main>`.
That little bit of repetition (head + nav) is on purpose: each file can be read from top to bottom and shown to the teacher without jumping to another file.

| File | Role |
| --- | --- |
| `views/home.ejs` | Landing page: title, text, button link "Publier un trajet", link "Trouver un trajet". |
| `views/login.ejs` | Login card (`<article>`): form posts to `/login`. Server error shown as `<p role="alert"><strong>…</strong></p>`. |
| `views/signup.ejs` | Signup card: form posts to `/signup`. |
| `views/trip.ejs` | Future trips (`/trips`): Leaflet map, then a `<ul>` built with `trips.forEach(...)` — one `<li data-from data-to>` per trip, action = request button or status text. |
| `views/dashboard.ejs` | Publish form, then "Mes trajets" with passenger requests and Accepter / Refuser buttons. |
| `public/pico.classless.min.css` | Pico CSS 2, classless build (MIT licence), stored locally so the demo works offline. |
| `public/maps.js` | Leaflet map: reads `data-from` / `data-to` on each trip article and draws markers + a dotted line. |

## EJS in one paragraph

EJS lets us mix HTML with JavaScript inside the `.ejs` files: `<% ... %>` runs code (loops, `if`), `<%= ... %>` writes an escaped value (for example a city name), `<%- ... %>` writes raw HTML. That's the only "template language" in the project; the rest of each file is ordinary HTML.

The navbar is the same block copied into each file. It shows the email + Déconnexion form when the `user` variable is set, and Connexion / Inscription otherwise. It uses `locals.user` because the login and signup pages are rendered without a `user` variable (so `user` alone would crash there).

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
| `data-from="…" data-to="…"` on each trip `<li>` | `maps.js` reads these to know which cities to place on the map. |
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
