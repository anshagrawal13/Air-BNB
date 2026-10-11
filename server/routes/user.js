const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/WrapAsync.js");
const { isLoggedIn } = require("../middleware/auth.js");
const { validateSignup, validateLogin } = require("../middleware/validate.js");
const userController = require("../controllers/user.js");

// Who am I? (used by React on page load)
router.get("/me", userController.currentUser);

// Account page data
router.get("/profile", isLoggedIn, wrapAsync(userController.profile));

// SignUp / LogIn / LogOut
router.post("/signup", validateSignup, wrapAsync(userController.signup));
router.post("/login", validateLogin, userController.login);
router.post("/logout", userController.logout);

module.exports = router;
