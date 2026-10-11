// Authentication / authorization middleware.
// Errors are thrown as ExpressError; the central error handler in app.js turns them into JSON.
const Listing = require("../models/listing");
const Review = require("../models/review");
const ExpressError = require("../utils/ExpressError.js");
const wrapAsync = require("../utils/WrapAsync.js");

// The user must be logged in (Passport session).
module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        throw new ExpressError(401, "You must be logged in to do that");
    }
    next();
};

// The logged-in user must own the listing in :id.
module.exports.isOwner = wrapAsync(async (req, res, next) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }
    if (!listing.owner || !listing.owner.equals(req.user._id)) {
        throw new ExpressError(403, "You must be the owner of this listing");
    }
    next();
});

// The logged-in user must have written the review in :reviewId.
module.exports.isReviewAuthor = wrapAsync(async (req, res, next) => {
    const review = await Review.findById(req.params.reviewId);
    if (!review) {
        throw new ExpressError(404, "Review not found");
    }
    if (!review.author || !review.author.equals(req.user._id)) {
        throw new ExpressError(403, "You must be the author of this review");
    }
    next();
});
