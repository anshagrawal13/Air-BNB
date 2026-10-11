const mongoose = require("mongoose");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const BookingNight = require("../models/bookingNight");
const ExpressError = require("../utils/ExpressError.js");
const { validateStay, listNights, todayKey } = require("../utils/dates.js");
const { calculatePrice, CURRENCY, SERVICE_FEE_PERCENT } = require("../utils/pricing.js");
const { getCancellationInfo, FREE_CANCELLATION_DAYS } = require("../utils/cancellation.js");

// MongoDB reports "this night is already taken" as a duplicate-key error (code 11000).
function isDuplicateKeyError(err) {
    if (!err) return false;
    if (err.code === 11000) return true;
    return Array.isArray(err.writeErrors) && err.writeErrors.some((w) => (w.code || (w.err && w.err.code)) === 11000);
}

// Adds the cancellation info the UI needs to a booking before it is sent out.
function present(booking) {
    const obj = booking.toObject ? booking.toObject() : booking;
    return { ...obj, cancellation: getCancellationInfo(obj) };
}

// Loads the listing for a booking request and checks the guest count.
async function loadBookableListing(listingId, guests, user) {
    const listing = await Listing.findById(listingId);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }
    if (listing.owner && user && listing.owner.equals(user._id)) {
        throw new ExpressError(403, "You can't book your own listing.");
    }
    if (guests > listing.maxGuests) {
        throw new ExpressError(400, `This place sleeps at most ${listing.maxGuests} guest${listing.maxGuests > 1 ? "s" : ""}.`);
    }
    return listing;
}

// Are all the nights free right now? (Only a preview: the real protection is the
// unique index used in createBooking below.)
async function findTakenNights(listingId, nights) {
    const taken = await BookingNight.find({ listing: listingId, day: { $in: nights } }, "day").lean();
    return taken.map((n) => n.day);
}

// GET /api/bookings/policy  -> the rules, so the UI never hard-codes them
module.exports.policy = (req, res) => {
    res.json({
        currency: CURRENCY,
        serviceFeePercent: SERVICE_FEE_PERCENT,
        freeCancellationDays: FREE_CANCELLATION_DAYS,
        today: todayKey(), // the server's idea of "today", so date pickers agree with the server
        timezone: process.env.APP_TIMEZONE || "Asia/Kolkata",
        paymentsEnabled: false,
        paymentNote: "No payment is collected in this app. A confirmed booking only reserves the dates.",
    });
};

// GET /api/listings/:id/quote?checkIn=2026-12-01&checkOut=2026-12-04&guests=2
// Price breakdown + availability. Never creates anything.
module.exports.quote = async (req, res) => {
    const { checkIn, checkOut } = req.query;
    const guests = Number(req.query.guests || 1);

    const problem = validateStay(checkIn, checkOut);
    if (problem) throw new ExpressError(400, problem);
    if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
        throw new ExpressError(400, "Guests must be a whole number between 1 and 20.");
    }

    const listing = await loadBookableListing(req.params.id, guests, req.user);
    const nights = listNights(checkIn, checkOut);
    const price = calculatePrice({ pricePerNight: listing.price, nights: nights.length, cleaningFee: listing.cleaningFee });

    const taken = await findTakenNights(listing._id, nights);
    const available = taken.length === 0;

    res.json({
        checkIn,
        checkOut,
        guests,
        available,
        message: available ? "These dates are available." : "Sorry, this place is not available for all of those dates. Please try different dates.",
        unavailableNights: taken.sort(),
        ...price,
    });
};

// POST /api/bookings   { listingId, checkIn, checkOut, guests }
//
// HOW DOUBLE-BOOKING IS PREVENTED (atomic, no race window):
//   1. Work out the price on the server (the browser can't send a price).
//   2. Insert one BookingNight document per night. A UNIQUE index on (listing, day)
//      makes MongoDB reject the insert if any night is already taken, even when two
//      requests arrive at the same instant. Only ONE of them can ever win a night.
//   3. If the nights were reserved, create the Booking document.
//   4. If anything fails after step 2, the nights are released again.
module.exports.createBooking = async (req, res) => {
    const { listingId, checkIn, checkOut, guests } = req.body;

    const problem = validateStay(checkIn, checkOut);
    if (problem) throw new ExpressError(400, problem);
    if (!/^[0-9a-fA-F]{24}$/.test(listingId)) throw new ExpressError(404, "Listing not found");

    const listing = await loadBookableListing(listingId, guests, req.user);
    const nights = listNights(checkIn, checkOut);
    const price = calculatePrice({ pricePerNight: listing.price, nights: nights.length, cleaningFee: listing.cleaningFee });

    // Create the id first so the night documents can point at the booking.
    const bookingId = new mongoose.Types.ObjectId();

    // STEP 2: reserve the nights.
    try {
        await BookingNight.insertMany(
            nights.map((day) => ({ listing: listing._id, day, booking: bookingId })),
            { ordered: true }
        );
    } catch (err) {
        await BookingNight.deleteMany({ booking: bookingId }); // release any nights we did get
        if (isDuplicateKeyError(err)) {
            throw new ExpressError(409, "Sorry, those dates were just booked by someone else. Please choose different dates.");
        }
        throw err;
    }

    // STEP 3: save the booking itself.
    try {
        const booking = await Booking.create({
            _id: bookingId,
            listing: listing._id,
            guest: req.user._id,
            host: listing.owner,
            checkIn,
            checkOut,
            guests,
            ...price,
            status: "confirmed",
            paymentStatus: "unpaid",
            listingSnapshot: {
                title: listing.title,
                location: listing.location,
                country: listing.country,
                imageUrl: listing.image && listing.image.url,
            },
        });
        res.status(201).json({ booking: present(booking), message: "Booking confirmed!" });
    } catch (err) {
        // STEP 4: undo the reservation so the dates don't stay blocked.
        await BookingNight.deleteMany({ booking: bookingId });
        throw err;
    }
};

// GET /api/bookings  -> bookings the logged-in user made as a guest
module.exports.myBookings = async (req, res) => {
    const bookings = await Booking.find({ guest: req.user._id })
        .populate("listing", "title image location country")
        .sort({ checkIn: -1 });
    res.json(bookings.map(present));
};

// GET /api/bookings/host  -> bookings for listings the logged-in user owns
// The host sees the guest's username and email (needed to contact them) and nothing else.
module.exports.hostBookings = async (req, res) => {
    const bookings = await Booking.find({ host: req.user._id })
        .populate("listing", "title image location country")
        .populate("guest", "username email")
        .sort({ checkIn: -1 });
    res.json(bookings.map(present));
};

// GET /api/bookings/:id  -> only the guest who booked, or the host who owns the listing
module.exports.showBooking = async (req, res) => {
    const booking = await Booking.findById(req.params.id)
        .populate("listing", "title image location country")
        .populate("guest", "username email")
        .populate("host", "username");

    if (!booking) {
        throw new ExpressError(404, "Booking not found");
    }

    const isGuest = booking.guest && booking.guest._id.equals(req.user._id);
    const isHost = booking.host && booking.host._id.equals(req.user._id);
    if (!isGuest && !isHost) {
        throw new ExpressError(403, "You don't have access to this booking.");
    }

    const data = present(booking);
    data.viewerRole = isGuest ? "guest" : "host";
    // The host may see who is coming; a guest only needs the host's username.
    if (isGuest) data.guest = { _id: booking.guest._id, username: booking.guest.username };
    res.json(data);
};

// POST /api/bookings/:id/cancel  -> only the guest who made the booking
module.exports.cancelBooking = async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
        throw new ExpressError(404, "Booking not found");
    }
    if (!booking.guest.equals(req.user._id)) {
        throw new ExpressError(403, "Only the guest who made this booking can cancel it.");
    }

    const info = getCancellationInfo(booking);
    if (!info.canCancel) {
        throw new ExpressError(409, info.reason);
    }

    // The "status: confirmed" condition makes this safe if the button is clicked twice:
    // only one request can flip the status.
    const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, status: "confirmed" },
        { status: "cancelled", cancelledAt: new Date(), refundEligible: info.refundEligible },
        { returnDocument: "after" }
    );
    if (!updated) {
        throw new ExpressError(409, "This booking is already cancelled.");
    }

    // Free the nights so other guests can book these dates. The Booking record stays as history.
    await BookingNight.deleteMany({ booking: booking._id });

    res.json({
        booking: present(updated),
        message: info.refundEligible
            ? "Booking cancelled. You are eligible for a full refund."
            : "Booking cancelled. This cancellation is not refund eligible.",
    });
};
