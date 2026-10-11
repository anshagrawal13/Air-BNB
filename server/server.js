// Starts the backend: connects to MongoDB, then listens for requests.
if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const mongoose = require("mongoose");
const createApp = require("./app.js");
const BookingNight = require("./models/bookingNight.js");
const Booking = require("./models/booking.js");

const PORT = process.env.PORT || 8080;

async function start() {
    if (!process.env.ATLASDB_URL || !process.env.SECRET) {
        console.error("Missing ATLASDB_URL or SECRET. Copy .env.example to .env and fill it in.");
        process.exit(1);
    }

    await mongoose.connect(process.env.ATLASDB_URL);
    console.log("connection successful");

    // Make sure the unique index that prevents double bookings exists BEFORE we accept requests.
    await BookingNight.init();
    await Booking.init();

    createApp().listen(PORT, () => {
        console.log(`server is listening on port ${PORT}`);
    });
}

start().catch((err) => {
    console.error("Could not start the server:", err);
    process.exit(1);
});
