const Listing = require("../models/listing");
const Review = require("../models/review");
const Booking = require("../models/booking");
const BookingNight = require("../models/bookingNight");
const ExpressError = require("../utils/ExpressError.js");
const { validateStay, listNights, todayKey } = require("../utils/dates.js");
const { STATES, POPULAR_PLACES, PROPERTY_TYPES, PROPERTY_TYPE_VALUES, AMENITIES } = require("../utils/india.js");
const { changedFields } = require("../utils/listingChanges.js");

const MAX_GALLERY = 4;

// "Wifi, Pool,  wifi" -> ["Wifi", "Pool"]
function parseAmenities(text) {
    if (!text) return [];
    const seen = new Set();
    const result = [];
    for (const raw of text.split(",")) {
        const item = raw.trim().slice(0, 40);
        if (item && !seen.has(item.toLowerCase())) {
            seen.add(item.toLowerCase());
            result.push(item);
        }
    }
    return result.slice(0, 20);
}

// The form sends lat/lng as numbers or "" (already validated by Joi). -> { lat, lng } or null
function parseCoordinates({ lat, lng }) {
    const empty = (v) => v === "" || v === undefined || v === null;
    return empty(lat) || empty(lng) ? null : { lat: Number(lat), lng: Number(lng) };
}

// Pulls the uploaded files out of multer's `req.files`.
function getUploads(req) {
    const files = req.files || {};
    return {
        cover: (files["listing[image]"] || [])[0],
        gallery: (files["gallery"] || []).map((f) => ({ url: f.path, filename: f.filename })),
    };
}

// Turns a populated listing into the small object the listing cards need.
function toCard(listing) {
    const ratings = (listing.reviews || []).map((r) => r.rating).filter(Boolean);
    const { reviews, ...rest } = listing;
    return {
        ...rest,
        reviewCount: ratings.length,
        ratingAvg: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    };
}

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SORTS = {
    newest: { createdAt: -1, _id: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: -1 },
};
const PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 48;

function wholeNumber(value, name, { min = 0, max = 10000000 } = {}) {
    if (value === undefined || value === "") return undefined;
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) throw new ExpressError(400, `${name} must be a whole number between ${min} and ${max}.`);
    return n;
}

// GET /api/listings?q=goa&checkIn=2026-12-01&checkOut=2026-12-05&guests=2
//     &category=villa&minPrice=1000&maxPrice=5000&amenities=Wifi,Pool&sort=price_asc&page=2
// Every query parameter is optional. Only listings in India are returned. With dates, only
// listings that are free for ALL those nights (and big enough for the guests) are returned.
// Result: { listings, total, page, limit, hasMore }  ("Load more" asks for the next page).
module.exports.index = async (req, res) => {
    const { q, checkIn, checkOut, guests, category, amenities, sort } = req.query;
    const filter = { country: /^india$/i };
    const and = [];

    if (typeof q === "string" && q.trim()) {
        const pattern = new RegExp(escapeRegex(q.trim().slice(0, 60)), "i");
        filter.$or = [{ title: pattern }, { location: pattern }, { state: pattern }];
    }

    if (guests !== undefined) {
        const count = Number(guests);
        if (!Number.isInteger(count) || count < 1 || count > 20) {
            throw new ExpressError(400, "Guests must be a whole number between 1 and 20.");
        }
        // Older listings saved before this field existed have no maxGuests in the
        // database; they count as 4 (the schema default).
        const DEFAULT_MAX_GUESTS = 4;
        and.push(
            count <= DEFAULT_MAX_GUESTS
                ? { $or: [{ maxGuests: { $gte: count } }, { maxGuests: { $exists: false } }] }
                : { maxGuests: { $gte: count } }
        );
    }

    if (category !== undefined && category !== "") {
        if (!PROPERTY_TYPE_VALUES.includes(category)) throw new ExpressError(400, "Unknown property type.");
        filter.category = category;
    }

    const minPrice = wholeNumber(req.query.minPrice, "Minimum price");
    const maxPrice = wholeNumber(req.query.maxPrice, "Maximum price");
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        throw new ExpressError(400, "Minimum price can't be higher than the maximum price.");
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        filter.price = {};
        if (minPrice !== undefined) filter.price.$gte = minPrice;
        if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    // Every amenity asked for must be present (case-insensitive exact match).
    if (typeof amenities === "string" && amenities.trim()) {
        for (const name of amenities.split(",").slice(0, 10)) {
            if (name.trim()) and.push({ amenities: new RegExp(`^${escapeRegex(name.trim().slice(0, 40))}$`, "i") });
        }
    }

    if (checkIn || checkOut) {
        const problem = validateStay(checkIn, checkOut);
        if (problem) throw new ExpressError(400, problem);

        const taken = await BookingNight.distinct("listing", { day: { $in: listNights(checkIn, checkOut) } });
        if (taken.length) filter._id = { $nin: taken };
    }

    if (sort !== undefined && sort !== "" && !SORTS[sort]) throw new ExpressError(400, "Unknown sort order.");
    const page = wholeNumber(req.query.page, "Page", { min: 1, max: 100000 }) || 1;
    const limit = wholeNumber(req.query.limit, "Limit", { min: 1, max: MAX_PAGE_SIZE }) || PAGE_SIZE;

    if (and.length) filter.$and = and;

    const [total, listings] = await Promise.all([
        Listing.countDocuments(filter),
        Listing.find(filter)
            .populate("reviews", "rating")
            .sort(SORTS[sort] || SORTS.newest)
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
    ]);
    res.json({ listings: listings.map(toCard), total, page, limit, hasMore: page * limit < total });
};

// GET /api/listings/meta -> the lists the search filters and the listing form need
module.exports.meta = (req, res) => {
    res.json({ states: STATES, propertyTypes: PROPERTY_TYPES, amenities: AMENITIES, popularPlaces: POPULAR_PLACES });
};

// GET /api/listings/mine  (login required) -> the logged-in user's own listings
module.exports.mine = async (req, res) => {
    const listings = await Listing.find({ owner: req.user._id }).populate("reviews", "rating").sort({ createdAt: -1 }).lean();
    res.json(listings.map(toCard));
};

module.exports.createListing = async (req, res) => {
    const { cover, gallery } = getUploads(req);
    if (!cover) {
        throw new ExpressError(400, "Listing image is required");
    }

    const { image, amenities, clearGallery, lat, lng, ...fields } = req.body.listing;
    const newListing = new Listing(fields);
    const pin = parseCoordinates({ lat, lng });
    if (pin) newListing.coordinates = pin;
    newListing.amenities = parseAmenities(amenities);
    newListing.owner = req.user._id;
    newListing.image = { url: cover.path, filename: cover.filename };
    newListing.gallery = gallery;
    await newListing.save();

    res.status(201).json({
        listing: newListing,
        message: "New Listing Created Successfully !!",
    });
};

module.exports.showListing = async (req, res) => {
    const listing = await Listing.findById(req.params.id)
        .populate({
            path: "reviews",
            populate: { path: "author", select: "username" },
        })
        .populate("owner", "username createdAt");

    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }
    res.json(listing);
};

module.exports.updateListing = async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    const { cover, gallery } = getUploads(req);
    const { image, amenities, clearGallery, lat, lng, ...fields } = req.body.listing;
    const pin = parseCoordinates({ lat, lng });

    // An edit that changes nothing is not a successful update.
    const changed = changedFields(
        listing,
        { ...fields, amenities, amenitiesList: parseAmenities(amenities), coordinates: pin },
        { newFiles: Boolean(cover) || gallery.length > 0, clearGallery: clearGallery === "true" }
    );
    if (changed.length === 0) {
        throw new ExpressError(422, "No changes detected. Please modify at least one field before saving.");
    }

    listing.set(fields);
    listing.set("coordinates", pin || undefined);
    if (amenities !== undefined) listing.amenities = parseAmenities(amenities);
    if (cover) listing.image = { url: cover.path, filename: cover.filename };

    // New gallery photos are added to the existing ones (maximum MAX_GALLERY in total).
    const current = clearGallery === "true" ? [] : listing.gallery.map((g) => ({ url: g.url, filename: g.filename }));
    listing.gallery = [...current, ...gallery].slice(0, MAX_GALLERY);

    await listing.save();
    res.json({ listing, message: "Listing Updated Successfully !!" });
};

module.exports.deleteListing = async (req, res) => {
    const { id } = req.params;

    // Don't delete a listing that still has guests coming.
    const upcoming = await Booking.countDocuments({
        listing: id,
        status: "confirmed",
        checkOut: { $gt: todayKey() },
    });
    if (upcoming > 0) {
        throw new ExpressError(
            409,
            `This listing has ${upcoming} upcoming booking${upcoming > 1 ? "s" : ""}. Wait until they finish before deleting it.`
        );
    }

    const listing = await Listing.findByIdAndDelete(id);
    if (listing) {
        await Review.deleteMany({ _id: { $in: listing.reviews } });
        await BookingNight.deleteMany({ listing: id });
        // Old bookings are kept as history (they store a copy of the listing details).
    }
    res.json({ message: "Listing Deleted Successfully !!" });
};
