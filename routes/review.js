const express = require("express");
const router = express.Router({mergeParams: true});
const wrapAsync = require("../utils/WrapAsync.js");
const Review = require("../models/review.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const {isLoggedIn, isReviewAuthor, validateReview} = require("../middleware.js");
const reviewController = require("../controllers/review.js");
const review = require("../models/review.js");


// REVIEWS -->> ROUTE

router.post("/",
    isLoggedIn, 
    validateReview, 
    wrapAsync(reviewController.createReviews)
);

// REVIEWS -->> DELETE

router.delete("/:reviewId", 
    isLoggedIn, 
    isReviewAuthor,
    wrapAsync(reviewController.deleteReviews)
);


module.exports = router;