# CovoitGo

Express + Mongoose + Nunjucks + vanilla CSS. Auth is JWT in an httpOnly cookie + bcrypt.

## Run

```bash
npm install
node seed.js
npm start
```

Demo accounts (password `demo1234`):

- `yasmine@covoitgo.ma`
- `omar@covoitgo.ma`
- `salma@covoitgo.ma`

## Tasks and where they live

1. **Map removed** — no Leaflet CDN, no `public/maps.js`, no coordinate fields on `Trip`.
2. **Search** — `GET /` in `server.js` filters `from`, `to`, `date`, `maxPrice`; only future trips with seats left. City lists come from `cities.js` (`CITIES`), shared with the publish form.
3. **Trip history** — `GET /trips/history` shows past trips as driver and past trips with an accepted reservation as passenger.
4. **Cancel reservation** — `POST /trips/:id/requests/:requestId/cancel` does one atomic `findOneAndUpdate` matching trip, passenger, status (`pending` or `accepted`) and future date, then sets status to `cancelled`.
5. **Ratings** — `Rating.js` stores `author`, `target`, `trip`, `score` (1-5), `comment` with a unique index on `(author, target, trip)`. `POST /trips/:id/ratings` checks the trip is past and that author/target are driver and accepted passenger. `GET /users/:id` shows the average.

## Key points to explain

- **Seats on cancel:** `seats` is the total capacity; remaining places are always computed from accepted request statuses. Cancelling an accepted request changes its status once, so the seat comes back exactly once. A second cancel matches nothing because the request is no longer `pending` or `accepted`.
- **No transactions:** the cancel is a single conditional update. Concurrent requests can only have one of them match the current status.
- **Rating rules:** the author must be the driver or an accepted passenger. The driver rates accepted passengers; a passenger rates the driver. Self-rating, rating before departure, and rating a non-participant are rejected. The unique index prevents duplicates for the same author, target and trip.
- **Average rating:** computed from `Rating` documents with `$avg`, so there is no stored average that can become stale.
- **Search validation:** bad city, date or price returns `400`; search runs server-side and only shows future trips that still have seats.

## Quick demo

1. Log in as Yasmine, open **Mes trajets**: a past trip as driver and a past trip as passenger are listed. Rate Salma, then log in as Salma and open **Mon profil** to see the average.
2. On the home page, use search filters and confirm the selected values stay in the form.
3. Log in as Omar: his seeded accepted request on Yasmine's future Agadir trip shows **Annuler ma réservation** on the home page. Cancel it and see the remaining seats increase.
