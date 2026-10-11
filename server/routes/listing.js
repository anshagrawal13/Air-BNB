const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/WrapAsync.js");
const { isLoggedIn, isOwner } = require("../middleware/auth.js");
const { validateListing, validateObjectId } = require("../middleware/validate.js");
const { upload } = require("../cloudConfig.js");

const listingController = require("../controllers/listing.js");
const bookingController = require("../controllers/booking.js");

// One cover image ("listing[image]") plus up to 4 extra photos ("gallery").
const uploadImages = upload.fields([
    { name: "listing[image]", maxCount: 1 },
    { name: "gallery", maxCount: 4 },
]);

// Index (with optional search/filter) + Create
router
    .route("/")
    .get(wrapAsync(listingController.index))
    .post(
        isLoggedIn,
        uploadImages,
        validateListing,
        wrapAsync(listingController.createListing)
    );

// Lists for the filters and the listing form: states, property types, amenities (before "/:id")
router.get("/meta", listingController.meta);

// The logged-in user's own listings (must come before "/:id")
router.get("/mine", isLoggedIn, wrapAsync(listingController.mine));

// Price breakdown + availability for a date range
router.get("/:id/quote", validateObjectId("id"), wrapAsync(bookingController.quote));

// Show + Update + Delete
router
    .route("/:id")
    .get(validateObjectId("id"), wrapAsync(listingController.showListing))
    .patch(
        validateObjectId("id"),
        isLoggedIn,
        isOwner,
        uploadImages,
        validateListing,
        wrapAsync(listingController.updateListing)
    )
    .delete(
        validateObjectId("id"),
        isLoggedIn,
        isOwner,
        wrapAsync(listingController.deleteListing)
    );

module.exports = router;
