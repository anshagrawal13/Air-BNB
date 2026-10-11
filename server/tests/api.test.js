// End-to-end API tests: they start the real Express app and talk to it over HTTP.
//
// They need a MongoDB to run against. Point MONGO_TEST_URI at an EMPTY, throw-away
// database (the test wipes it!):
//
//   MONGO_TEST_URI=mongodb://127.0.0.1:27017/wanderlust_test npm test
//
// Without MONGO_TEST_URI these tests are skipped.
process.env.NODE_ENV = "test";
process.env.SECRET = process.env.SECRET || "test-secret";
process.env.APP_TIMEZONE = "Asia/Kolkata";

const test = require("node:test");
const assert = require("node:assert/strict");
const session = require("express-session");
const mongoose = require("mongoose");

const TEST_URI = process.env.MONGO_TEST_URI;
const skip = TEST_URI ? false : "set MONGO_TEST_URI to run the API tests";

const { todayKey, addDays } = require("../utils/dates.js");

// ---- tiny HTTP client that remembers the login cookie, one per "browser" ----
function makeClient(base) {
    let cookie = "";
    async function call(method, path, body) {
        const headers = {};
        if (cookie) headers.cookie = cookie;
        let payload;
        if (body instanceof FormData) payload = body;
        else if (body !== undefined) {
            headers["content-type"] = "application/json";
            payload = JSON.stringify(body);
        }
        const res = await fetch(base + path, { method, headers, body: payload });
        const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
        if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
        let data = null;
        try { data = await res.json(); } catch (e) { /* no body */ }
        return { status: res.status, data };
    }
    return {
        get: (p) => call("GET", p),
        post: (p, b) => call("POST", p, b),
        patch: (p, b) => call("PATCH", p, b),
        del: (p) => call("DELETE", p),
    };
}

// 1x1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

function listingForm(overrides = {}, { withImage = true } = {}) {
    const fields = { title: "Test Villa", description: "A lovely place", price: "1000", location: "Calangute", state: "Goa", country: "India", category: "villa", maxGuests: "3", cleaningFee: "200", amenities: "Wifi, Pool, wifi", ...overrides };
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.append(`listing[${k}]`, v);
    if (withImage) form.append("listing[image]", new Blob([PNG], { type: "image/png" }), "pic.png");
    return form;
}

test("WanderLust API", { skip }, async (t) => {
    await mongoose.connect(TEST_URI);
    await mongoose.connection.dropDatabase();

    const BookingNight = require("../models/bookingNight.js");
    const Booking = require("../models/booking.js");
    await BookingNight.init();
    await Booking.init();

    const createApp = require("../app.js");
    const server = createApp({ sessionStore: new session.MemoryStore() }).listen(0);
    const base = `http://127.0.0.1:${server.address().port}`;

    t.after(async () => {
        server.close();
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    const host = makeClient(base);
    const guest = makeClient(base);
    const other = makeClient(base);
    const anon = makeClient(base);

    const signup = (c, name) => c.post("/api/signup", { username: name, email: `${name}@example.com`, password: "secret123" });

    let listingId;
    const d = (n) => addDays(todayKey(), n); // d(5) = five days from today

    // ------------------------------------------------------------------ accounts
    await t.test("signup, me, logout, login", async () => {
        assert.equal((await signup(host, "hosty")).status, 201);
        assert.equal((await host.get("/api/me")).data.user.username, "hosty");
        assert.equal((await host.post("/api/logout")).status, 200);
        assert.equal((await host.get("/api/me")).data.user, null);
        assert.equal((await host.post("/api/login", { username: "hosty", password: "wrong-pass" })).status, 401);
        const ok = await host.post("/api/login", { username: "hosty", password: "secret123" });
        assert.equal(ok.status, 200);
        assert.equal(ok.data.user.password, undefined);
        assert.equal(ok.data.user.hash, undefined);
        assert.equal((await signup(guest, "guesty")).status, 201);
        assert.equal((await signup(other, "othery")).status, 201);
    });

    await t.test("signup validation: bad input and duplicates", async () => {
        const c = makeClient(base);
        assert.equal((await c.post("/api/signup", {})).status, 400);
        assert.equal((await c.post("/api/signup", { username: "x", email: "nope", password: "1" })).status, 400);
        assert.equal((await c.post("/api/signup", { username: "hosty", email: "new@example.com", password: "secret123" })).status, 400);
        assert.equal((await c.post("/api/signup", { username: "newname", email: "hosty@example.com", password: "secret123" })).status, 400);
        // NoSQL-injection style input is rejected, not executed
        assert.equal((await c.post("/api/login", { username: { $gt: "" }, password: { $gt: "" } })).status, 400);
    });

    // ------------------------------------------------------------------ listings
    await t.test("creating a listing needs login and an image", async () => {
        assert.equal((await anon.post("/api/listings", listingForm())).status, 401);
        const noImage = await host.post("/api/listings", listingForm({}, { withImage: false }));
        assert.equal(noImage.status, 400);
        const bad = await host.post("/api/listings", listingForm({ price: "-5" }));
        assert.equal(bad.status, 400);
    });

    await t.test("host creates a listing with an uploaded image", async () => {
        const res = await host.post("/api/listings", listingForm());
        assert.equal(res.status, 201);
        listingId = res.data.listing._id;
        assert.ok(res.data.listing.image.url);
        assert.deepEqual(res.data.listing.amenities, ["Wifi", "Pool"]);
        assert.equal(res.data.listing.price, 1000);
        assert.equal(res.data.listing.maxGuests, 3);
    });

    await t.test("non-image uploads are rejected", async () => {
        const form = listingForm({}, { withImage: false });
        form.append("listing[image]", new Blob(["hello"], { type: "text/plain" }), "x.txt");
        assert.equal((await host.post("/api/listings", form)).status, 400);
    });

    await t.test("listing is visible, searchable, and in 'mine'", async () => {
        const all = await anon.get("/api/listings");
        assert.equal(all.status, 200);
        assert.equal(all.data.listings.length, 1);
        assert.equal(all.data.total, 1);
        assert.equal((await anon.get("/api/listings?q=goa")).data.listings.length, 1);
        assert.equal((await anon.get("/api/listings?q=paris")).data.listings.length, 0);
        assert.equal((await anon.get("/api/listings?q=.*")).data.listings.length, 0); // regex characters are escaped
        assert.equal((await anon.get("/api/listings?guests=3")).data.listings.length, 1);
        assert.equal((await anon.get("/api/listings?guests=4")).data.listings.length, 0);
        assert.equal((await anon.get("/api/listings?guests=0")).status, 400);
        assert.equal((await host.get("/api/listings/mine")).data.length, 1);
        assert.equal((await guest.get("/api/listings/mine")).data.length, 0);
        assert.equal((await anon.get("/api/listings/mine")).status, 401);
        const one = await anon.get(`/api/listings/${listingId}`);
        assert.equal(one.data.owner.username, "hosty");
        assert.equal((await anon.get("/api/listings/not-an-id")).status, 404);
        assert.equal((await anon.get("/api/listings/aaaaaaaaaaaaaaaaaaaaaaaa")).status, 404);
    });

    await t.test("only the owner can edit; edit keeps the image", async () => {
        assert.equal((await anon.patch(`/api/listings/${listingId}`, listingForm())).status, 401);
        assert.equal((await other.patch(`/api/listings/${listingId}`, listingForm())).status, 403);
        const res = await host.patch(`/api/listings/${listingId}`, listingForm({ title: "Renamed Villa", price: "1200" }, { withImage: false }));
        assert.equal(res.status, 200);
        assert.equal(res.data.listing.title, "Renamed Villa");
        assert.equal(res.data.listing.price, 1200);
        assert.ok(res.data.listing.image.url);
    });


    // ------------------------------------------------------------------ India-only + edit validation
    await t.test("India only: foreign countries, unknown states and bad pins are rejected by the server", async () => {
        const post = (o) => host.post("/api/listings", listingForm(o));
        const us = await post({ country: "United States" });
        assert.equal(us.status, 400);
        assert.match(us.data.error, /India/);
        assert.equal((await post({ state: "California" })).status, 400);
        assert.equal((await post({ state: "" })).status, 400);
        assert.equal((await post({ category: "castle" })).status, 400);
        assert.equal((await post({ lat: "48.85", lng: "2.35" })).status, 400); // Paris
        assert.equal((await post({ lat: "15.5" })).status, 400); // only one of the two
        assert.equal((await anon.get("/api/listings")).data.total, 1); // nothing was created
    });

    await t.test("India only: state and country are normalised, map pin is saved", async () => {
        const res = await host.post("/api/listings", listingForm({ title: "Pin test", state: "kerala", country: "india", lat: "9.4981", lng: "76.3388" }));
        assert.equal(res.status, 201);
        assert.equal(res.data.listing.state, "Kerala");
        assert.equal(res.data.listing.country, "India");
        assert.deepEqual(res.data.listing.coordinates, { lat: 9.4981, lng: 76.3388 });
        const shown = await anon.get(`/api/listings/${res.data.listing._id}`);
        assert.equal(shown.data.coordinates.lat, 9.4981);
        assert.equal((await host.del(`/api/listings/${res.data.listing._id}`)).status, 200);
    });

    await t.test("edit: an unchanged form is rejected, a real change is accepted", async () => {
        const url = `/api/listings/${listingId}`;
        const current = (await anon.get(url)).data;
        const same = {
            title: current.title, description: current.description, price: String(current.price), location: current.location,
            state: current.state, country: current.country, category: current.category, maxGuests: String(current.maxGuests),
            cleaningFee: String(current.cleaningFee), amenities: current.amenities.join(", "),
        };
        const none = await host.patch(url, listingForm(same, { withImage: false }));
        assert.equal(none.status, 422);
        assert.match(none.data.error, /No changes detected/);

        // whitespace, line endings, amenity order/case are not real changes
        const sneaky = await host.patch(url, listingForm({ ...same, title: `  ${current.title}  `, amenities: "pool,  WIFI" }, { withImage: false }));
        assert.equal(sneaky.status, 422);

        // only the owner is told anything: others still get 401/403 first
        assert.equal((await other.patch(url, listingForm(same, { withImage: false }))).status, 403);
        assert.equal((await anon.patch(url, listingForm(same, { withImage: false }))).status, 401);

        // each kind of change is detected
        for (const change of [{ price: String(current.price + 1) }, { state: "Goa", location: "Anjuna" }, { category: "beach" }, { amenities: "Wifi, Pool, Kitchen" }, { lat: "15.5", lng: "73.8" }]) {
            const ok = await host.patch(url, listingForm({ ...same, ...change }, { withImage: false }));
            assert.equal(ok.status, 200, JSON.stringify(change));
            // put it back so the next change is compared with the original again
            const back = await host.patch(url, listingForm({ ...same, lat: "", lng: "" }, { withImage: false }));
            assert.equal(back.status, 200, "restore after " + JSON.stringify(change));
        }
        // a new image alone counts as a change
        assert.equal((await host.patch(url, listingForm(same))).status, 200);
        const after = (await anon.get(url)).data;
        assert.equal(after.title, current.title);
        assert.ok(!after.coordinates || after.coordinates.lat == null);
    });

    await t.test("search: filters, sorting, pagination and meta", async () => {
        const make = async (o) => (await host.post("/api/listings", listingForm(o))).data.listing._id;
        const cheap = await make({ title: "Cheap Hostel", price: "500", location: "Paharganj", state: "Delhi", category: "budget", amenities: "Wifi", maxGuests: "1" });
        const grand = await make({ title: "Grand Palace Stay", price: "20000", location: "Udaipur", state: "Rajasthan", category: "premium", amenities: "Wifi, Pool, Spa" });
        const ids = [cheap, grand];
        const list = async (qs) => (await anon.get(`/api/listings${qs}`)).data;
        const titles = async (qs) => (await list(qs)).listings.map((l) => l.title);

        assert.deepEqual(await titles("?q=rajasthan"), ["Grand Palace Stay"]); // search by state
        assert.deepEqual(await titles("?q=paharganj"), ["Cheap Hostel"]);
        assert.deepEqual(await titles("?category=budget"), ["Cheap Hostel"]);
        assert.deepEqual(await titles("?minPrice=10000"), ["Grand Palace Stay"]);
        assert.deepEqual(await titles("?maxPrice=600"), ["Cheap Hostel"]);
        assert.deepEqual(await titles("?amenities=pool,wifi"), ["Grand Palace Stay", "Renamed Villa"]);
        assert.deepEqual(await titles("?amenities=spa"), ["Grand Palace Stay"]);

        assert.deepEqual(await titles("?sort=price_asc"), ["Cheap Hostel", "Renamed Villa", "Grand Palace Stay"]);
        assert.deepEqual(await titles("?sort=price_desc"), ["Grand Palace Stay", "Renamed Villa", "Cheap Hostel"]);

        const page1 = await list("?sort=price_asc&limit=2");
        assert.equal(page1.listings.length, 2);
        assert.equal(page1.total, 3);
        assert.equal(page1.hasMore, true);
        const page2 = await list("?sort=price_asc&limit=2&page=2");
        assert.deepEqual(page2.listings.map((l) => l.title), ["Grand Palace Stay"]);
        assert.equal(page2.hasMore, false);

        for (const bad of ["?minPrice=abc", "?minPrice=500&maxPrice=100", "?category=castle", "?sort=random", "?page=0", "?limit=1000"]) {
            assert.equal((await anon.get(`/api/listings${bad}`)).status, 400, bad);
        }

        const meta = (await anon.get("/api/listings/meta")).data;
        assert.ok(meta.states.includes("Goa") && !meta.states.includes("California"));
        assert.ok(meta.propertyTypes.some((t) => t.value === "villa"));

        for (const id of ids) assert.equal((await host.del(`/api/listings/${id}`)).status, 200);
    });

    await t.test("listings from outside India (older data) are hidden from search but not broken", async () => {
        const Listing = require("../models/listing.js");
        const old = await Listing.create({ title: "Old Paris Flat", description: "x", price: 100, location: "Paris", country: "France", image: { url: "x", filename: "x" } });
        assert.equal((await anon.get("/api/listings")).data.total, 1);
        assert.equal((await anon.get(`/api/listings/${old._id}`)).status, 200);
        await Listing.deleteOne({ _id: old._id });
    });

    // ------------------------------------------------------------------ quotes
    await t.test("quote: server-side price breakdown", async () => {
        const q = await guest.get(`/api/listings/${listingId}/quote?checkIn=${d(10)}&checkOut=${d(13)}&guests=2`);
        assert.equal(q.status, 200);
        assert.equal(q.data.available, true);
        assert.equal(q.data.nights, 3);
        assert.equal(q.data.subtotal, 3600); // 3 x 1200
        assert.equal(q.data.serviceFee, 360); // 10%
        assert.equal(q.data.cleaningFee, 200);
        assert.equal(q.data.total, 3600 + 360 + 200);
    });

    await t.test("quote: date and guest validation", async () => {
        const q = (qs) => guest.get(`/api/listings/${listingId}/quote?${qs}`);
        assert.equal((await q(`checkIn=${d(-2)}&checkOut=${d(2)}&guests=1`)).status, 400); // past
        assert.equal((await q(`checkIn=${d(5)}&checkOut=${d(5)}&guests=1`)).status, 400); // zero nights
        assert.equal((await q(`checkIn=${d(6)}&checkOut=${d(5)}&guests=1`)).status, 400); // backwards
        assert.equal((await q(`checkIn=banana&checkOut=${d(5)}&guests=1`)).status, 400);
        assert.equal((await q(`checkIn=${d(5)}&checkOut=${d(6)}&guests=9`)).status, 400); // too many guests
        assert.equal((await q(`checkIn=${d(5)}&checkOut=${d(6)}&guests=0`)).status, 400);
        assert.equal((await q(`checkIn=${d(5)}&checkOut=${d(60)}&guests=1`)).status, 400); // too long
        assert.equal((await host.get(`/api/listings/${listingId}/quote?checkIn=${d(5)}&checkOut=${d(6)}&guests=1`)).status, 403); // own listing
    });

    // ------------------------------------------------------------------ bookings
    let bookingA; // d(10) -> d(13)

    await t.test("booking requires login and valid input", async () => {
        const body = { listingId, checkIn: d(10), checkOut: d(13), guests: 2 };
        assert.equal((await anon.post("/api/bookings", body)).status, 401);
        assert.equal((await guest.post("/api/bookings", { ...body, guests: 9 })).status, 400);
        assert.equal((await guest.post("/api/bookings", { ...body, checkIn: d(-1) })).status, 400);
        assert.equal((await guest.post("/api/bookings", { ...body, checkOut: d(10) })).status, 400);
        assert.equal((await guest.post("/api/bookings", { ...body, listingId: "zzz" })).status, 404);
        assert.equal((await guest.post("/api/bookings", { ...body, listingId: "aaaaaaaaaaaaaaaaaaaaaaaa" })).status, 404);
        assert.equal((await host.post("/api/bookings", body)).status, 403); // can't book own place
        assert.equal(await Booking.countDocuments(), 0);
        assert.equal(await BookingNight.countDocuments(), 0); // failed attempts leave nothing behind
    });

    await t.test("booking is created; the server ignores a price sent by the browser", async () => {
        const res = await guest.post("/api/bookings", { listingId, checkIn: d(10), checkOut: d(13), guests: 2, total: 1, subtotal: 1, pricePerNight: 1 });
        assert.equal(res.status, 201);
        bookingA = res.data.booking;
        assert.equal(bookingA.status, "confirmed");
        assert.equal(bookingA.paymentStatus, "unpaid");
        assert.equal(bookingA.nights, 3);
        assert.equal(bookingA.pricePerNight, 1200);
        assert.equal(bookingA.total, 4160);
        assert.equal(bookingA.listingSnapshot.title, "Renamed Villa");
        assert.equal(await BookingNight.countDocuments({ booking: bookingA._id }), 3);
    });

    await t.test("overlapping dates are rejected; back-to-back stays are allowed", async () => {
        const overlap = async (c, ci, co) => c.post("/api/bookings", { listingId, checkIn: ci, checkOut: co, guests: 1 });
        assert.equal((await overlap(other, d(10), d(13))).status, 409); // identical
        assert.equal((await overlap(other, d(12), d(15))).status, 409); // overlaps the end
        assert.equal((await overlap(other, d(8), d(11))).status, 409); // overlaps the start
        assert.equal((await overlap(other, d(11), d(12))).status, 409); // inside
        assert.equal((await overlap(other, d(9), d(14))).status, 409); // surrounds
        // a rejected booking must not leave partial nights behind
        assert.equal(await BookingNight.countDocuments({ listing: listingId }), 3);
        // same day check-out / check-in is fine
        assert.equal((await overlap(other, d(13), d(15))).status, 201);
        assert.equal((await overlap(other, d(8), d(10))).status, 201);
        // quote reports the clash
        const q = await guest.get(`/api/listings/${listingId}/quote?checkIn=${d(11)}&checkOut=${d(12)}&guests=1`);
        assert.equal(q.data.available, false);
        assert.deepEqual(q.data.unavailableNights, [d(11)]);
        // availability search hides the listing for taken dates
        assert.equal((await anon.get(`/api/listings?checkIn=${d(11)}&checkOut=${d(12)}`)).data.listings.length, 0);
        assert.equal((await anon.get(`/api/listings?checkIn=${d(20)}&checkOut=${d(22)}`)).data.listings.length, 1);
    });

    await t.test("simultaneous requests for the same dates: exactly one wins", async () => {
        const racers = [];
        for (let i = 0; i < 8; i++) {
            const c = makeClient(base);
            assert.equal((await signup(c, `racer${i}`)).status, 201);
            racers.push(c);
        }
        const results = await Promise.all(
            racers.map((c) => c.post("/api/bookings", { listingId, checkIn: d(30), checkOut: d(33), guests: 1 }))
        );
        const statuses = results.map((r) => r.status).sort();
        assert.equal(statuses.filter((s) => s === 201).length, 1, `statuses were ${statuses}`);
        assert.equal(statuses.filter((s) => s === 409).length, 7, `statuses were ${statuses}`);
        assert.equal(await BookingNight.countDocuments({ listing: listingId, day: { $gte: d(30), $lt: d(33) } }), 3);
        assert.equal(await Booking.countDocuments({ listing: listingId, checkIn: d(30), status: "confirmed" }), 1);
    });

    await t.test("simultaneous partially-overlapping requests never double-book a night", async () => {
        const clients = [];
        for (let i = 0; i < 6; i++) {
            const c = makeClient(base);
            assert.equal((await signup(c, `shifter${i}`)).status, 201);
            clients.push(c);
        }
        // stays that overlap neighbours: 40-43, 41-44, 42-45, ...
        await Promise.all(clients.map((c, i) => c.post("/api/bookings", { listingId, checkIn: d(40 + i), checkOut: d(43 + i), guests: 1 })));
        const nights = await BookingNight.find({ listing: listingId, day: { $gte: d(40), $lt: d(50) } }).lean();
        assert.equal(new Set(nights.map((n) => n.day)).size, nights.length); // no night twice
        const bookings = await Booking.find({ listing: listingId, checkIn: { $gte: d(40), $lt: d(46) }, status: "confirmed" }).lean();
        assert.equal(nights.length, bookings.reduce((sum, b) => sum + b.nights, 0)); // nights match bookings exactly
    });

    // ------------------------------------------------------------------ viewing + authorization
    await t.test("only the guest and the host can see a booking", async () => {
        assert.equal((await anon.get(`/api/bookings/${bookingA._id}`)).status, 401);
        const asGuest = await guest.get(`/api/bookings/${bookingA._id}`);
        assert.equal(asGuest.status, 200);
        assert.equal(asGuest.data.viewerRole, "guest");
        assert.equal(asGuest.data.guest.email, undefined);
        const asHost = await host.get(`/api/bookings/${bookingA._id}`);
        assert.equal(asHost.status, 200);
        assert.equal(asHost.data.viewerRole, "host");
        assert.equal(asHost.data.guest.username, "guesty");
        assert.equal(asHost.data.guest.email, "guesty@example.com");
        assert.equal((await other.get(`/api/bookings/${bookingA._id}`)).status, 403);
        assert.equal((await guest.get("/api/bookings/not-an-id")).status, 404);
    });

    await t.test("booking lists: guests see theirs, hosts see bookings on their listings", async () => {
        const mine = await guest.get("/api/bookings");
        assert.equal(mine.data.length, 1);
        assert.equal(mine.data[0]._id, bookingA._id);
        assert.equal((await other.get("/api/bookings")).data.length, 2);
        const hostView = await host.get("/api/bookings/host");
        assert.ok(hostView.data.length >= 4);
        assert.equal(hostView.data[0].guest.password, undefined);
        assert.equal((await guest.get("/api/bookings/host")).data.length, 0); // guests own no listings
        assert.equal((await anon.get("/api/bookings")).status, 401);
    });

    await t.test("profile counts", async () => {
        const p = await guest.get("/api/profile");
        assert.deepEqual(p.data.counts, { listings: 0, trips: 1, hostBookings: 0 });
        assert.equal((await anon.get("/api/profile")).status, 401);
    });

    // ------------------------------------------------------------------ cancellation
    await t.test("cancelling: only the guest, once, frees the dates, keeps the record", async () => {
        const url = `/api/bookings/${bookingA._id}/cancel`;
        assert.equal((await anon.post(url)).status, 401);
        assert.equal((await other.post(url)).status, 403);
        assert.equal((await host.post(url)).status, 403);

        const res = await guest.post(url);
        assert.equal(res.status, 200);
        assert.equal(res.data.booking.status, "cancelled");
        assert.equal(res.data.booking.refundEligible, true); // 10 days ahead
        assert.ok(res.data.booking.cancelledAt);

        assert.equal(await BookingNight.countDocuments({ booking: bookingA._id }), 0); // dates freed
        assert.equal(await Booking.countDocuments({ _id: bookingA._id }), 1); // record kept
        assert.equal((await guest.post(url)).status, 409); // already cancelled

        // cancelled booking still shows in history
        const mine = await guest.get("/api/bookings");
        assert.equal(mine.data[0].status, "cancelled");
        assert.equal(mine.data[0].cancellation.canCancel, false);

        // ...and the freed dates can be booked again
        const rebook = await other.post("/api/bookings", { listingId, checkIn: d(10), checkOut: d(13), guests: 1 });
        assert.equal(rebook.status, 201);
    });

    await t.test("late cancellation is allowed but not refund eligible; check-in day is not cancellable", async () => {
        const late = await guest.post("/api/bookings", { listingId, checkIn: d(1), checkOut: d(2), guests: 1 });
        assert.equal(late.status, 201);
        const res = await guest.post(`/api/bookings/${late.data.booking._id}/cancel`);
        assert.equal(res.status, 200);
        assert.equal(res.data.booking.refundEligible, false);

        const today = await guest.post("/api/bookings", { listingId, checkIn: d(0), checkOut: d(1), guests: 1 });
        assert.equal(today.status, 201); // booking for today is allowed...
        const denied = await guest.post(`/api/bookings/${today.data.booking._id}/cancel`);
        assert.equal(denied.status, 409); // ...but it is too late to cancel
        assert.equal((await Booking.findById(today.data.booking._id)).status, "confirmed");
    });

    await t.test("double-clicking cancel leaves one consistent cancelled booking", async () => {
        const b = await guest.post("/api/bookings", { listingId, checkIn: d(60), checkOut: d(62), guests: 1 });
        const id = b.data.booking._id;
        const url = `/api/bookings/${id}/cancel`;
        const results = await Promise.all([guest.post(url), guest.post(url), guest.post(url)]);
        const statuses = results.map((r) => r.status);

        // On real MongoDB the conditional update in cancelBooking is atomic, so exactly one
        // request gets 200 and the rest get 409. The SQLite-backed MongoDB emulator used in
        // development does not guarantee that, so here we only assert what must be true on
        // ANY database: no server errors, and one clean final state.
        assert.ok(statuses.every((s) => s === 200 || s === 409), `statuses were ${statuses}`);
        assert.ok(statuses.includes(200), `statuses were ${statuses}`);
        assert.equal(await Booking.countDocuments({ _id: id }), 1); // history kept, never duplicated
        assert.equal((await Booking.findById(id)).status, "cancelled");
        assert.equal(await BookingNight.countDocuments({ booking: id }), 0); // dates freed
        assert.equal((await guest.post(url)).status, 409); // later clicks are refused
    });

    // ------------------------------------------------------------------ deleting + reviews
    await t.test("a listing with upcoming bookings can't be deleted", async () => {
        assert.equal((await other.del(`/api/listings/${listingId}`)).status, 403);
        const res = await host.del(`/api/listings/${listingId}`);
        assert.equal(res.status, 409);
        assert.match(res.data.error, /upcoming booking/);
        assert.equal((await anon.get(`/api/listings/${listingId}`)).status, 200);
    });

    await t.test("reviews: login required, validated, author-only delete", async () => {
        const url = `/api/listings/${listingId}/reviews`;
        assert.equal((await anon.post(url, { review: { rating: 5, comment: "great" } })).status, 401);
        assert.equal((await guest.post(url, { review: { rating: 9, comment: "great" } })).status, 400);
        assert.equal((await guest.post(url, { review: { rating: 5, comment: "" } })).status, 400);
        const ok = await guest.post(url, { review: { rating: 4, comment: "Lovely stay" } });
        assert.equal(ok.status, 201);
        assert.equal(ok.data.review.author.username, "guesty");
        const reviewUrl = `${url}/${ok.data.review._id}`;
        assert.equal((await other.del(reviewUrl)).status, 403);
        assert.equal((await guest.del(reviewUrl)).status, 200);
        assert.equal((await guest.del(reviewUrl)).status, 404);
    });

    await t.test("a listing with no upcoming bookings can be deleted; its history stays", async () => {
        // an empty listing owned by someone else's account
        const r = await other.post("/api/listings", listingForm({ title: "Throwaway" }));
        const id = r.data.listing._id;
        const del = await other.del(`/api/listings/${id}`);
        assert.equal(del.status, 200);
        assert.equal((await anon.get(`/api/listings/${id}`)).status, 404);
    });

    await t.test("errors never leak internals", async () => {
        const bad = await fetch(`${base}/api/login`, { method: "POST", headers: { "content-type": "application/json" }, body: "{not json" });
        assert.equal(bad.status, 400);
        const body = await bad.json();
        assert.deepEqual(Object.keys(body), ["error"]);
        const missing = await anon.get("/api/nothing-here");
        assert.equal(missing.status, 404);
        assert.deepEqual(Object.keys(missing.data), ["error"]);
    });
});
