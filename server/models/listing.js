const mongoose = require("mongoose");

const { PROPERTY_TYPE_VALUES } = require("../utils/india.js");

const imageSchema = { url: String, filename: String };

const listingSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: String,
        image: imageSchema, // cover image
        gallery: [{ url: String, filename: String, _id: false }], // extra photos (optional)
        price: { type: Number, min: 0 }, // rupees per night
        location: String, // city / area, e.g. "Calangute"
        state: String, // Indian state or union territory, e.g. "Goa"
        country: { type: String, default: "India" },
        category: { type: String, enum: PROPERTY_TYPE_VALUES }, // property type (older listings have none)
        // Optional map pin (approximate is fine). Never required, never guessed by the server.
        coordinates: { lat: Number, lng: Number },
        seedId: { type: String, index: true }, // set only by init/index.js so sample data can be refreshed safely

        // Added for the booking system. Older listings that don't have these fields
        // simply get the defaults when they are read.
        amenities: [String],
        maxGuests: { type: Number, default: 4, min: 1 },
        cleaningFee: { type: Number, default: 0, min: 0 }, // flat rupees per booking

        reviews: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Review", // Model Name
            },
        ],
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
