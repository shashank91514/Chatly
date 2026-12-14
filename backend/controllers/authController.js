
// Import authentication business logic from authServices (plural filename)
const {
    registerUser,
    loginUser
} = require("../services/authServices");

// ================= REGISTER CONTROLLER =================

/**
 * Handles POST /api/auth/register.
 * Extracts registration details from req.body, delegates validation and creation to registerUser,
 * and responds with HTTP 201 Created and the sanitized user object (no password).
 */
const register = async (req, res, next) => {
    try {
        // Fallback to {} prevents a crash if a client sends a request with an empty body
        const { name, email, password } = req.body || {};

        const user = await registerUser(name, email, password);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            user
        });

    } catch (error) {
        // Forward validation or duplicate-email errors to errorMiddleware
        next(error);
    }
};


// ================= LOGIN CONTROLLER =================

/**
 * Handles POST /api/auth/login.
 * Verifies user credentials via loginUser and returns HTTP 200 with the user profile and signed JWT token.
 */
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};

        const result = await loginUser(email, password);

        res.status(200).json({
            success: true,
            message: "Login successful",
            user: result.user,
            token: result.token
        });

    } catch (error) {
        // Forward authentication errors (400/401) to errorMiddleware
        next(error);
    }
};


// ================= EXPORT CONTROLLERS =================

module.exports = { register, login };
