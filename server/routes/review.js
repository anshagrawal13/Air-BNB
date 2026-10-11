const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/WrapAsync.js");
const { isLoggedIn, isReviewAuthor } = require("../middleware/auth.js");
const { validateReview, validateObjectId } = require("../middleware/validate.js");
const reviewController = require("../controllers/review.js");

// Create review
router.post(
    "/",
    validateObjectId("id"),
    isLoggedIn,
    validateReview,
    wrapAsync(reviewController.createReviews)
);

// Delete review
router.delete(
    "/:reviewId",
    validateObjectId("id", "reviewId"),
    isLoggedIn,
    isReviewAuthor,
    wrapAsync(reviewController.deleteReviews)
);

module.exports = router;
