// Express router for user discovery and profile management endpoints
const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
    getMyProfile,
    getUsers,
    searchUsers,
    getUserProfile,
    updateMyProfile,
    updateMyPassword
} = require("../controllers/userController");

const router = express.Router();

// Protect all routes below with JWT authentication; req.userId is set on every request
router.use(authMiddleware);

// Specific "/me" and "/search" routes must be registered before "/:id" so Express does not treat "me" or "search" as an :id parameter
// GET /api/users/me — Fetch the logged-in user's own profile
router.get("/me", getMyProfile);
// PUT /api/users/me — Update the logged-in user's name, email, or bio
router.put("/me", updateMyProfile);
// PUT /api/users/me/password — Change the logged-in user's password after verifying the current password
router.put("/me/password", updateMyPassword);
// GET /api/users/search?q= — Search other users by name or email
router.get("/search", searchUsers);
// GET /api/users — List all other users with last message preview and unread counts
router.get("/", getUsers);
// GET /api/users/:id — Fetch a single user's public profile by MongoDB ID
router.get("/:id", getUserProfile);

module.exports = router;
