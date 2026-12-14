// User model and service functions for user listing, search, profile viewing, and updates
const User = require("../models/User");
const {
    fetchUsersWithConversationMeta,
    getUserProfileById,
    updateUserProfile,
    changeUserPassword
} = require("../services/userServices");

/**
 * GET /api/users/me
 * Returns the currently authenticated user's profile using req.userId set by authMiddleware.
 */
const getMyProfile = async (req, res, next) => {
    try {
        // .select("-password") ensures the hashed password is never sent to the client
        const user = await User.findById(req.userId).select("-password");

        if (!user) {
            res.status(404);
            throw new Error("User not found");
        }

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/users
 * Fetches all registered users except the logged-in user, enriched with last message preview and unread counts.
 */
const getUsers = async (req, res, next) => {
    try {
        const { search = "", page = 1, limit = 50 } = req.query;
        const result = await fetchUsersWithConversationMeta(req.userId, {
            search,
            page,
            limit
        });

        res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/users/search?q=...
 * Searches other registered users by name or email (supports both `q` and `search` query params).
 */
const searchUsers = async (req, res, next) => {
    try {
        const query = req.query.q ?? req.query.search ?? "";
        const { page = 1, limit = 50 } = req.query;
        const result = await fetchUsersWithConversationMeta(req.userId, {
            search: query,
            page,
            limit
        });

        res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/users/:id
 * Retrieves a specific user's public profile (without password) by ID.
 */
const getUserProfile = async (req, res, next) => {
    try {
        const user = await getUserProfileById(req.params.id);

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/users/me
 * Updates the authenticated user's own profile fields (name, email, bio).
 * Uses req.userId from the verified JWT so users cannot edit another person's account.
 */
const updateMyProfile = async (req, res, next) => {
    try {
        const user = await updateUserProfile(req.userId, req.body || {});

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/users/me/password
 * Changes the authenticated user's password after checking their current password.
 */
const updateMyPassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body || {};
        await changeUserPassword(req.userId, currentPassword, newPassword);

        res.status(200).json({
            success: true,
            message: "Password updated successfully"
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyProfile,
    getUsers,
    searchUsers,
    getUserProfile,
    updateMyProfile,
    updateMyPassword
};
