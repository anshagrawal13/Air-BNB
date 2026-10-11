// Joi schemas: every piece of incoming data is checked here before it reaches the database.
const Joi = require("joi");
const { PROPERTY_TYPE_VALUES, normalizeState, isIndia, inIndiaBounds } = require("./utils/india.js");

// India only: the state must be a real Indian state / union territory and the country must be India.
const indianState = Joi.string().trim().required().custom((value, helpers) => {
    const state = normalizeState(value);
    return state || helpers.error("any.invalid");
}).messages({ "any.invalid": "State must be an Indian state or union territory", "string.empty": "State is required" });

const indiaOnly = Joi.string().trim().default("India").custom((value, helpers) => {
    return isIndia(value) ? "India" : helpers.error("any.invalid");
}).messages({ "any.invalid": "WanderLust only lists places in India" });

// Map pin: both numbers or both empty. Empty strings come from untouched form fields.
const coordinate = Joi.number().allow("", null);

// Listing form fields arrive as text (multipart/form-data), so numbers are written
// as strings like "1200". Joi converts them to numbers for us.
module.exports.listingSchema = Joi.object({
    listing: Joi.object({
        title: Joi.string().trim().max(100).required(),
        description: Joi.string().trim().max(2000).required(),
        location: Joi.string().trim().max(100).required(),
        state: indianState,
        country: indiaOnly,
        category: Joi.string().valid(...PROPERTY_TYPE_VALUES).required().messages({ "any.only": "Choose a property type from the list" }),
        lat: coordinate,
        lng: coordinate,
        price: Joi.number().integer().min(0).max(1000000).required(),
        // Optional booking-related fields
        maxGuests: Joi.number().integer().min(1).max(20),
        cleaningFee: Joi.number().integer().min(0).max(100000),
        amenities: Joi.string().trim().max(600).allow(""), // comma separated: "Wifi, Pool, Parking"
        clearGallery: Joi.string().valid("true", "false"),
        image: Joi.string().allow("", null),
    }).required().custom((listing, helpers) => {
        const hasLat = listing.lat !== "" && listing.lat != null;
        const hasLng = listing.lng !== "" && listing.lng != null;
        if (hasLat !== hasLng) return helpers.message("Give both latitude and longitude, or leave both empty");
        if (hasLat && !inIndiaBounds(listing.lat, listing.lng)) return helpers.message("The map pin must be inside India");
        return listing;
    }),
});

module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        rating: Joi.number().integer().required().min(1).max(5),
        comment: Joi.string().trim().max(1000).required(),
    }).required(),
});

module.exports.signupSchema = Joi.object({
    username: Joi.string().trim().min(3).max(30).required(),
    email: Joi.string().trim().email().max(100).required(),
    password: Joi.string().min(6).max(100).required(),
});

module.exports.loginSchema = Joi.object({
    username: Joi.string().trim().max(100).required(),
    password: Joi.string().max(100).required(),
});

const day = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

// POST /api/bookings   (note: there is deliberately NO price field; the server calculates it)
module.exports.bookingSchema = Joi.object({
    listingId: Joi.string().required(),
    checkIn: day.required(),
    checkOut: day.required(),
    guests: Joi.number().integer().min(1).max(20).required(),
}).options({ stripUnknown: true }); // anything else the browser sends (like a "total") is thrown away
