const passport = require("passport");
const User = require("../models/user");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const ExpressError = require("../utils/ExpressError.js");

// Only send what the frontend needs (never the password hash/salt).
const publicUser = (user) => ({
    _id: user._id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
});

module.exports.signup = async (req, res, next) => {
    try {
        const { username, email, password } = req.body;

        const emailTaken = await User.findOne({ email: email.toLowerCase() });
        if (emailTaken) {
            throw new ExpressError(400, "An account with that email already exists.");
        }

        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) => {
            if (err) {
                return next(err);
            }
            res.status(201).json({
                user: publicUser(registeredUser),
                message: "user was registered",
            });
        });
    } catch (e) {
        // e.g. "A user with the given username is already registered"
        next(e instanceof ExpressError ? e : new ExpressError(400, e.message));
    }
};

module.exports.login = (req, res, next) => {
    passport.authenticate("local", (err, user, info) => {
        if (err) {
            return next(err);
        }
        if (!user) {
            return next(new ExpressError(401, "Password or username is incorrect"));
        }
        req.login(user, (err) => {
            if (err) {
                return next(err);
            }
            res.json({
                user: publicUser(user),
                message: "Welcome back to WanderLust",
            });
        });
    })(req, res, next);
};

module.exports.logout = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        res.json({ message: "you are logged out!" });
    });
};

// Lets the React app find out who is logged in (session cookie -> user).
module.exports.currentUser = (req, res) => {
    res.json({ user: req.user ? publicUser(req.user) : null });
};

// GET /api/profile -> the account page: user details plus a few counts
module.exports.profile = async (req, res) => {
    const [listings, trips, hostBookings] = await Promise.all([
        Listing.countDocuments({ owner: req.user._id }),
        Booking.countDocuments({ guest: req.user._id }),
        Booking.countDocuments({ host: req.user._id, status: "confirmed" }),
    ]);
    res.json({ user: publicUser(req.user), counts: { listings, trips, hostBookings } });
};
