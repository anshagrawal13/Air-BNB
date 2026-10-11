const mongoose = require("mongoose");

// One document per reservation. Cancelled bookings are kept (status: "cancelled") for history.
//
// checkIn / checkOut are plain "YYYY-MM-DD" strings (check-in inclusive, check-out
// exclusive; see utils/dates.js). All money is in whole rupees (integers).
const bookingSchema = new mongoose.Schema(
    {
        listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
        guest: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

        checkIn: { type: String, required: true },
        checkOut: { type: String, required: true },
        guests: { type: Number, required: true, min: 1 },

        // Price at the moment of booking (later edits to the listing don't change old bookings)
        currency: { type: String, default: "INR" },
        pricePerNight: { type: Number, required: true, min: 0 },
        nights: { type: Number, required: true, min: 1 },
        subtotal: { type: Number, required: true, min: 0 },
        cleaningFee: { type: Number, default: 0, min: 0 },
        serviceFee: { type: Number, default: 0, min: 0 },
        total: { type: Number, required: true, min: 0 },

        // Reservation state and payment state are separate on purpose:
        // "confirmed" means the dates are reserved; it does NOT mean money was collected.
        status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
        paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
        cancelledAt: Date,
        refundEligible: Boolean, // set when cancelled, according to the cancellation policy

        // A copy of the listing details, so booking history still reads well if the listing changes
        listingSnapshot: {
            title: String,
            location: String,
            country: String,
            imageUrl: String,
        },
    },
    { timestamps: true }
);

bookingSchema.index({ guest: 1, checkIn: -1 });
bookingSchema.index({ host: 1, checkIn: -1 });
bookingSchema.index({ listing: 1, status: 1, checkOut: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
