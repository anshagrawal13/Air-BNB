const express = require('express');
const router = express.Router();
const User = require("../models/user.js")
const wrapAsync = require("../utils/WrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const passport = require("passport");
const { saveRedirectUrl } = require('../middleware.js');
const userController = require("../controllers/user.js");
const user = require('../models/user.js');


// SignUp

router
    .route("/signup")
       .get( 
            userController.signupForm)
        .post(
            wrapAsync(userController.signup)
    );

// LogIn 

router
    .route("/login")
       .get(
            userController.loginForm) 
        .post(
            saveRedirectUrl,
            passport.authenticate("local", {
                failureRedirect: "/login",
                failureFlash: true
            }),
            wrapAsync(userController.login)
    );

// LogOut

router.get("/logout",
    userController.logout
);

module.exports = router;