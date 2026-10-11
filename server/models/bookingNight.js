const mongoose = require("mongoose");

// THE DOUBLE-BOOKING LOCK.
//
// Every night of every confirmed booking is stored as its own small document.
// A UNIQUE index on (listing, day) means MongoDB itself refuses a second booking
// of the same night, even when two requests arrive at the exact same moment.
// That is atomic and works on a normal single MongoDB server (no transactions needed).
//
//   Booking 25th -> 28th  creates nights: 25, 26, 27
//   Booking 28th -> 30th  creates nights: 28, 29        <- allowed (check-out day is free)
//   Booking 27th -> 29th  tries nights: 27, 28          <- rejected (27 is taken)
//
// When a booking is cancelled its night documents are deleted, which frees the dates.
const bookingNightSchema = new mongoose.Schema({
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    day: { type: String, required: true }, // "YYYY-MM-DD"
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
});

bookingNightSchema.index({ listing: 1, day: 1 }, { unique: true });
bookingNightSchema.index({ booking: 1 });

module.exports = mongoose.model("BookingNight", bookingNightSchema);
