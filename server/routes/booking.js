const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/WrapAsync.js");
const { isLoggedIn } = require("../middleware/auth.js");
const { validateBooking, validateObjectId } = require("../middleware/validate.js");
const bookingController = require("../controllers/booking.js");

// Public: the booking rules (currency, fees, cancellation window)
router.get("/policy", bookingController.policy);

// Everything below needs a logged-in user.
router.use(isLoggedIn);

router.post("/", validateBooking, wrapAsync(bookingController.createBooking));
router.get("/", wrapAsync(bookingController.myBookings)); // bookings I made
router.get("/host", wrapAsync(bookingController.hostBookings)); // bookings on my listings (must be before "/:id")
router.get("/:id", validateObjectId("id"), wrapAsync(bookingController.showBooking));
router.post("/:id/cancel", validateObjectId("id"), wrapAsync(bookingController.cancelBooking));

module.exports = router;
