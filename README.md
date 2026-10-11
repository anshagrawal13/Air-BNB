# WanderLust (Airbnb-inspired)

Create, explore, review and **book** places to stay.

|              |                                                                                 |
| ------------ | ------------------------------------------------------------------------------- |
| **clients/** | React 19 + Vite + React Router (plain JavaScript)                               |
| **server/**  | Node.js + Express 5 + MongoDB (Mongoose), Passport sessions, Cloudinary uploads |

The two apps are separate: each has its own `package.json`, its own dev server, and they talk over HTTP (`/api`).

## Folder structure

```
server/
  app.js            builds the Express app (CORS, sessions, routes, error handler)
  server.js         connects to MongoDB and starts listening
  models/           user, listing, review, booking, bookingNight
  routes/           listing, review, booking, user
  controllers/      the logic behind each route
  middleware/       auth.js (login/ownership checks), validate.js (Joi + id checks)
  utils/            dates.js, pricing.js, cancellation.js (the booking rules)
  tests/            rules.test.js (unit), api.test.js (end-to-end API)
  init/             optional sample-data seeder
clients/
  src/pages/        Home, ListingShow, ListingCreate/Edit, Checkout, BookingDetails,
                    MyBookings, HostBookings, MyListings, Profile, Login, Signup
  src/components/   Navbar, Footer, ListingCard, BookingWidget, ListingForm, Gallery, ...
  src/context/      AuthContext (who is logged in), FlashContext (messages)
  src/styles/app.css   the whole design system
```

## Setup and run

You need **Node.js 20+** and a MongoDB database (MongoDB Atlas or a local MongoDB).

**1. Backend** (Terminal 1)

```bash
cd server
cp .env.example .env      # then fill in the values (see below)
npm install
npm run dev               # http://localhost:8080  (npm start for normal startup)
```

**2. Frontend** (Terminal 2)

```bash
cd clients
npm install
npm run dev               # http://localhost:5173   <- open this in your browser
```

Other frontend scripts: `npm run build` (production build into `clients/dist`) and `npm run preview` (serves that build on http://localhost:4173).

### Environment variables

`server/.env`

| Variable                                          | Meaning                                                                                             |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `ATLASDB_URL`                                     | MongoDB connection string                                                                           |
| `SECRET`                                          | long random text; signs the login cookie and encrypts stored sessions                               |
| `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` | Cloudinary account (image uploads)                                                                  |
| `CLIENT_URL`                                      | address of the React app, allowed by CORS (default `http://localhost:5173`; comma-separate several) |
| `PORT`                                            | default `8080`                                                                                      |
| `APP_TIMEZONE`                                    | decides what "today" is for booking dates (default `Asia/Kolkata`)                                  |
| `COOKIE_SAMESITE`                                 | `lax` (default). Use `none` only if the React app and API are on different domains (needs HTTPS)    |

`clients/.env` (optional, the default already matches the backend)

| Variable       | Meaning                                                                     |
| -------------- | --------------------------------------------------------------------------- |
| `VITE_API_URL` | where the API lives, ending in `/api` (default `http://localhost:8080/api`) |

Secrets only ever live in `server/.env`. Nothing secret goes to the frontend.

### Sample data (optional)

```bash
cd server
node init/index.js                    # add or refresh 21 sample listings across India (safe to run again)
node init/index.js --offline          # no internet: stores placeholder pictures
node init/index.js --refresh-images   # look the photos up again
node init/index.js --remove-samples   # delete only the sample listings (never user-created ones)
ALLOW_DB_WIPE=true node init/index.js --wipe-all   # DEV ONLY: delete every listing (refuses when NODE_ENV=production)
```

- Normal runs **never delete anything**. Sample listings carry a `seedId`, so running the script again updates them in place instead of duplicating them, and listings created by users are left alone.
- Owner is a demo account (`demo_host` / `demo-password-123`).
- Photos: the script searches Wikimedia Commons for each destination and stores the URLs it finds (these are destination photos, not pictures of the made-up stays, and they carry their own Creative Commons licences, so check them before using the site commercially). If nothing can be found (offline), a neutral placeholder is stored. Replace them with your own photos any time.
- Hosts, stays and prices are fictional. There are **no sample reviews or ratings**: those only exist when users write them.
- Map pins are approximate (neighbourhood level), not exact addresses.

### Tests

```bash
cd server
npm test                                                          # unit tests only (no database needed)
MONGO_TEST_URI=mongodb://127.0.0.1:27017/wanderlust_test npm test # + API tests (WIPES that database!)
```

## How booking works

1. On a listing page pick **dates and guests**, then **Check availability**. The server returns the price breakdown and whether the dates are free.
2. **Reserve** opens the **checkout** page (price is requested from the server again), then **Confirm booking** creates the booking and shows the **confirmation** page.
3. Everything afterwards lives under **My bookings** (guest) and **Bookings I host** (host), each with a details page.

**Rules**

- **Dates:** check-in is _inclusive_, check-out is _exclusive_. A stay 25 to 28 Dec occupies the nights of 25, 26, 27, so another guest can check in on the 28th. Dates are plain `YYYY-MM-DD` strings. Past dates are rejected, check-out must be after check-in, maximum 30 nights.
- **Price (computed only on the server, whole rupees, INR):** `nights x price per night` + listing's cleaning fee + 10% service fee. Prices sent by the browser are ignored. The price is saved on the booking, so later edits to a listing never change old bookings.
- **No double booking:** every night of a confirmed booking is stored as its own document with a **unique index on (listing, day)**. MongoDB itself refuses a second booking of the same night, even when two requests arrive at the same instant (works on a normal single MongoDB server; no transactions needed). If any night is taken, the nights already reserved by that request are released and the guest gets a clear "just booked by someone else" message.
- **Cancellation:** the guest can cancel before the check-in day. If at least 2 days remain it is _refund eligible_; later it is allowed but _not refund eligible_. From the check-in day on it can't be cancelled. Cancelled bookings are **kept** (history) and their nights are released.
- **Payment:** no payment provider is configured. A booking is `confirmed` (dates reserved) with `paymentStatus: "unpaid"`, and the UI says plainly that nothing is charged. "Refund eligible" records what the policy says; no money moves.
- **Privacy:** a booking can only be opened by the guest who made it or the host who owns the listing (everyone else gets 403). Hosts see the guest's username and email; guests see the host's username. A listing with upcoming bookings can't be deleted.

## API (all under `/api`)

| Method               | Path                                                       | Notes                                                                                                                                                                                                                                                                                                 |
| -------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET                  | `/me`, `/profile`                                          | current user / account page data                                                                                                                                                                                                                                                                      |
| POST                 | `/signup`, `/login`, `/logout`                             |                                                                                                                                                                                                                                                                                                       |
| GET                  | `/listings`                                                | India only. Optional `q` (title / city / state), `checkIn`, `checkOut`, `guests`, `category`, `minPrice`, `maxPrice`, `amenities` (comma list, all required), `sort` (`newest`, `price_asc`, `price_desc`), `page`, `limit` (default 12, max 48). Returns `{ listings, total, page, limit, hasMore }` |
| GET                  | `/listings/meta`                                           | Indian states and union territories, property types, amenity suggestions, popular places                                                                                                                                                                                                              |
| GET                  | `/listings/mine`                                           | login required                                                                                                                                                                                                                                                                                        |
| POST                 | `/listings`                                                | login, multipart: `listing[...]`, `listing[image]`, `gallery` (up to 4)                                                                                                                                                                                                                               |
| GET / PATCH / DELETE | `/listings/:id`                                            | PATCH and DELETE: owner only. PATCH answers **422** `No changes detected...` when nothing actually changed                                                                                                                                                                                            |
| GET                  | `/listings/:id/quote?checkIn&checkOut&guests`              | price breakdown + availability                                                                                                                                                                                                                                                                        |
| POST / DELETE        | `/listings/:id/reviews`, `/listings/:id/reviews/:reviewId` | login; delete: author only                                                                                                                                                                                                                                                                            |
| GET                  | `/bookings/policy`                                         | currency, fees, cancellation window, server "today"                                                                                                                                                                                                                                                   |
| POST                 | `/bookings`                                                | `{listingId, checkIn, checkOut, guests}`                                                                                                                                                                                                                                                              |
| GET                  | `/bookings`, `/bookings/host`                              | mine as guest / on my listings                                                                                                                                                                                                                                                                        |
| GET                  | `/bookings/:id`                                            | guest or host only                                                                                                                                                                                                                                                                                    |
| POST                 | `/bookings/:id/cancel`                                     | guest only                                                                                                                                                                                                                                                                                            |

Errors always look like `{ "error": "message" }`; server errors never include stack traces.

## India-only listings and editing

- A listing needs a valid **Indian state or union territory**, a **property type** and `country: "India"`. The server rejects anything else (and map pins outside India) with a 400, whatever the browser sends. `GET /api/listings` only returns listings whose country is India.
- **Editing:** the server compares the submitted values with the saved listing (ignoring spaces, upper/lower case, line endings and the order of amenities). An edit that changes nothing (no field, no new photo, no "remove photos") is refused with 422 and is not treated as a successful update. The form shows the same message before sending anything.
- **Map:** optional latitude/longitude on the listing. With a pin, the listing page shows an OpenStreetMap embed (no extra package, no API key); without one, it shows the place name and a link to search for it. Nothing is guessed or geocoded.

## Notes for existing data

Listings saved before the India update have no state or property type. They keep working and can still be opened, but they only appear in the home page search if their country is India; open the listing's Edit page and choose a state and type to complete them. Listings in other countries are hidden from search (not deleted).

Listings created before the booking update also keep working: missing `maxGuests` counts as 4 and missing `cleaningFee` as 0. Login accounts, listings, reviews and images are unchanged.

# If you deploy the React app and the API on different domains, set `CLIENT_URL` on the server to the React app's address, and see `COOKIE_SAMESITE` above.
