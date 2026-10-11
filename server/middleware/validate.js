// Request validation middleware (Joi schemas live in ../schema.js).
const ExpressError = require("../utils/ExpressError.js");
const { discardUploads } = require("../cloudConfig.js");
const {
    listingSchema,
    reviewSchema,
    signupSchema,
    loginSchema,
    bookingSchema,
} = require("../schema.js");

function joiValidator(schema, { cleanupUploads = false } = {}) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body || {}, { stripUnknown: false });
        if (error) {
            if (cleanupUploads) discardUploads(req.files);
            throw new ExpressError(400, error.details.map((d) => d.message).join(", "));
        }
        req.body = value; // validated + converted values (e.g. "1200" -> 1200)
        next();
    };
}

module.exports.validateListing = joiValidator(listingSchema, { cleanupUploads: true });
module.exports.validateReview = joiValidator(reviewSchema);
module.exports.validateSignup = joiValidator(signupSchema);
module.exports.validateLogin = joiValidator(loginSchema);
module.exports.validateBooking = joiValidator(bookingSchema);

// A MongoDB id is exactly 24 hex characters.
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Rejects malformed ids (like /api/listings/abc) with a clean 404 instead of a database error.
module.exports.validateObjectId = (...paramNames) => (req, res, next) => {
    for (const name of paramNames) {
        if (!OBJECT_ID.test(String(req.params[name]))) {
            throw new ExpressError(404, "Not found");
        }
    }
    next();
};
