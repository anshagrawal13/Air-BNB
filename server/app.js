// Builds the Express app (routes, sessions, login, error handling).
// It does NOT connect to the database or start listening; server.js does that.
// Keeping them apart lets the automated tests start the app on their own.

if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test") {
    require("dotenv").config();
}

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");
const ExpressError = require("./utils/ExpressError.js");

const listingsRouter = require("./routes/listing.js");
const reviewsRouter = require("./routes/review.js");
const bookingsRouter = require("./routes/booking.js");
const userRouter = require("./routes/user.js");

// `sessionStore` can be passed in by tests; normally sessions live in MongoDB.
function createApp({ sessionStore } = {}) {
    const app = express();
    const isProduction = process.env.NODE_ENV === "production";

    // Behind a proxy (Render, Heroku, ...) so that secure cookies work.
    if (isProduction) {
        app.set("trust proxy", 1);
    }

    app.use(helmet());

    // Allow the React app (a different port in development) to call this API
    // and to send the login cookie. CLIENT_URL can list several origins, comma separated.
    const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);
    app.use(cors({ origin: allowedOrigins, credentials: true }));

    app.use(express.json({ limit: "100kb" }));
    app.use(express.urlencoded({ extended: true, limit: "100kb" }));

    const store =
        sessionStore ||
        MongoStore.create({
            mongoUrl: process.env.ATLASDB_URL,
            crypto: { secret: process.env.SECRET },
            touchAfter: 24 * 60 * 60,
        });

    if (store.on) {
        store.on("error", (err) => {
            console.log("ERROR in MONGO SESSION STORE", err);
        });
    }

    app.use(
        session({
            store,
            secret: process.env.SECRET,
            resave: false,
            saveUninitialized: false,
            cookie: {
                maxAge: 7 * 24 * 60 * 60 * 1000,
                httpOnly: true,
                // "lax" works when the React app and API are on the same site (localhost, or
                // sibling subdomains). If you deploy them on completely different domains,
                // set COOKIE_SAMESITE=none (this needs HTTPS, so NODE_ENV=production).
                sameSite: process.env.COOKIE_SAMESITE || "lax",
                secure: isProduction,
            },
        })
    );

    app.use(passport.initialize());
    app.use(passport.session());
    passport.use(new LocalStrategy(User.authenticate()));
    passport.serializeUser(User.serializeUser());
    passport.deserializeUser(User.deserializeUser());

    app.get("/api/health", (req, res) => res.json({ ok: true }));

    app.use("/api/listings", listingsRouter);
    app.use("/api/listings/:id/reviews", reviewsRouter);
    app.use("/api/bookings", bookingsRouter);
    app.use("/api", userRouter);

    // Anything else -> JSON 404
    app.use((req, res, next) => {
        next(new ExpressError(404, "Page not Found!!"));
    });

    // One place that turns every error into the same JSON shape: { error: "message" }
    app.use((err, req, res, next) => {
        if (res.headersSent) {
            return next(err);
        }

        let statusCode = 500;
        let message = "Something went wrong!!";

        if (err instanceof ExpressError) {
            statusCode = err.statusCode;
            message = err.message;
        } else if (err.name === "MulterError") {
            statusCode = 400;
            message = err.code === "LIMIT_FILE_SIZE" ? "Each image must be smaller than 5 MB" : "Invalid file upload";
        } else if (err.statusCode >= 400 && err.statusCode < 500 && err.message) {
            statusCode = err.statusCode; // e.g. the "only PNG and JPG" upload error
            message = err.message;
        } else if (err.type === "entity.parse.failed") {
            statusCode = 400;
            message = "Invalid JSON in request body";
        } else if (err.name === "ValidationError") {
            statusCode = 400;
            message = Object.values(err.errors || {}).map((e) => e.message).join(", ") || "Invalid data";
        } else if (err.name === "CastError") {
            statusCode = 404;
            message = "Not found";
        }

        // Log real server problems for the developer, but never send details to the browser.
        if (statusCode >= 500) {
            console.error(err);
        }

        res.status(statusCode).json({ error: message });
    });

    return app;
}

module.exports = createApp;
