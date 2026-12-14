// Express router for public authentication endpoints
const express = require("express");

const {
    register,
    login
} = require("../controllers/authController");

const router = express.Router();

// POST /api/auth/register — Create a new user account (public)
router.post("/register", register);

// POST /api/auth/login — Authenticate user credentials and issue a JWT token (public)
router.post("/login", login);

module.exports = router;