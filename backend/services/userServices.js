// User management service: handles listing users, searching, profile lookups, and profile/password updates
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Message = require("../models/Message");
const AppError = require("../utils/AppError");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Escapes special regex characters in user search strings to prevent regex injection or syntax errors
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Fetches all registered users except currentUserId (with optional search and pagination),
 * then enriches each user with the latest message exchanged and unread message count
 * using MongoDB aggregation pipelines.
 */
const fetchUsersWithConversationMeta = async (currentUserId, { search = "", page = 1, limit = 50 } = {}) => {
    // Sanitize pagination parameters (minimum page 1, limit capped between 1 and 100)
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (parsedPage - 1) * parsedLimit;

    // Exclude the currently authenticated user from the chat partner list
    const filter = {
        _id: { $ne: currentUserId }
    };

    // If a search query is provided, match case-insensitively against name or email
    const trimmedSearch = typeof search === "string" ? search.trim() : "";
    if (trimmedSearch) {
        const regex = new RegExp(escapeRegex(trimmedSearch), "i");
        filter.$or = [{ name: regex }, { email: regex }];
    }

    // Run user query (without passwords) and total count query in parallel
    const [users, total] = await Promise.all([
        User.find(filter)
            .select("-password")
            .sort({ name: 1 })
            .skip(skip)
            .limit(parsedLimit)
            .lean(),
        User.countDocuments(filter)
    ]);

    if (users.length === 0) {
        return {
            users: [],
            pagination: {
                total,
                page: parsedPage,
                limit: parsedLimit,
                pages: Math.ceil(total / parsedLimit) || 1
            }
        };
    }

    // Convert IDs to ObjectId for MongoDB aggregation $match stages
    const currentObjectId = new mongoose.Types.ObjectId(currentUserId);
    const otherIds = users.map((u) => u._id);

    // Aggregate (1) the newest message per conversation partner and (2) unread counts per sender
    const [lastMessages, unreadCounts] = await Promise.all([
        Message.aggregate([
            {
                // Find all messages between currentUserId and any of the listed users
                $match: {
                    $or: [
                        { sender: currentObjectId, receiver: { $in: otherIds } },
                        { sender: { $in: otherIds }, receiver: currentObjectId }
                    ]
                }
            },
            // Sort newest first so $first in $group picks the latest message
            { $sort: { createdAt: -1 } },
            {
                // Determine which user ID is the conversation partner (the other person)
                $addFields: {
                    partnerId: {
                        $cond: [{ $eq: ["$sender", currentObjectId] }, "$receiver", "$sender"]
                    }
                }
            },
            {
                // Keep only the single most recent message for each partner
                $group: {
                    _id: "$partnerId",
                    lastMessage: { $first: "$$ROOT" }
                }
            }
        ]),
        Message.aggregate([
            {
                // Count messages sent to the current user that have not yet been marked "read"
                $match: {
                    sender: { $in: otherIds },
                    receiver: currentObjectId,
                    status: { $ne: "read" }
                }
            },
            {
                $group: {
                    _id: "$sender",
                    count: { $sum: 1 }
                }
            }
        ])
    ]);

    // Build lookup maps for O(1) merging with the users array
    const lastMessageMap = new Map(
        lastMessages.map((entry) => [entry._id.toString(), entry.lastMessage])
    );
    const unreadMap = new Map(
        unreadCounts.map((entry) => [entry._id.toString(), entry.count])
    );

    const enrichedUsers = users.map((user) => {
        const idStr = user._id.toString();
        const lastMsg = lastMessageMap.get(idStr) || null;
        return {
            ...user,
            lastMessage: lastMsg
                ? {
                    _id: lastMsg._id,
                    text: lastMsg.text,
                    sender: lastMsg.sender,
                    receiver: lastMsg.receiver,
                    status: lastMsg.status,
                    createdAt: lastMsg.createdAt
                }
                : null,
            unreadCount: unreadMap.get(idStr) || 0
        };
    });

    // Sort conversations with the most recent message first, then alphabetically by name
    enrichedUsers.sort((a, b) => {
        const aTime = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
        const bTime = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
        if (bTime !== aTime) {
            return bTime - aTime;
        }
        return a.name.localeCompare(b.name);
    });

    return {
        users: enrichedUsers,
        pagination: {
            total,
            page: parsedPage,
            limit: parsedLimit,
            pages: Math.ceil(total / parsedLimit) || 1
        }
    };
};

/**
 * Looks up a single user by MongoDB ObjectId and returns their profile without the password.
 */
const getUserProfileById = async (userId) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError("Invalid user ID", 400);
    }

    const user = await User.findById(userId).select("-password").lean();
    if (!user) {
        throw new AppError("User not found", 404);
    }

    return user;
};

/**
 * Validates and updates allowed profile fields (name, email, bio) for currentUserId.
 */
const updateUserProfile = async (currentUserId, payload = {}) => {
    const { name, email, bio } = payload;
    const updates = {};

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            throw new AppError("Name cannot be empty", 400);
        }
        const trimmedName = name.trim();
        if (trimmedName.length < 2 || trimmedName.length > 60) {
            throw new AppError("Name must be between 2 and 60 characters", 400);
        }
        updates.name = trimmedName;
    }

    if (email !== undefined) {
        if (typeof email !== "string" || !email.trim()) {
            throw new AppError("Email cannot be empty", 400);
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (!EMAIL_REGEX.test(normalizedEmail)) {
            throw new AppError("Please provide a valid email address", 400);
        }
        const existing = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: currentUserId }
        });
        if (existing) {
            throw new AppError("Email is already in use", 409);
        }
        updates.email = normalizedEmail;
    }

    if (bio !== undefined) {
        if (typeof bio !== "string") {
            throw new AppError("Invalid bio format", 400);
        }
        const trimmedBio = bio.trim();
        if (trimmedBio.length > 200) {
            throw new AppError("Bio cannot exceed 200 characters", 400);
        }
        updates.bio = trimmedBio;
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError("No valid fields provided for update", 400);
    }

    const updatedUser = await User.findByIdAndUpdate(
        currentUserId,
        { $set: updates },
        { returnDocument: "after", runValidators: true }
    ).select("-password");

    if (!updatedUser) {
        throw new AppError("User not found", 404);
    }

    return updatedUser;
};

/**
 * Verifies the user's current password, hashes the new password, and saves it to MongoDB.
 */
const changeUserPassword = async (currentUserId, currentPassword, newPassword) => {
    if (!currentPassword || !newPassword) {
        throw new AppError("Current password and new password are required", 400);
    }

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
        throw new AppError("Invalid password format", 400);
    }

    if (newPassword.length < 6) {
        throw new AppError("New password must be at least 6 characters long", 400);
    }

    const user = await User.findById(currentUserId);
    if (!user) {
        throw new AppError("User not found", 404);
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
        throw new AppError("Current password is incorrect", 401);
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
};

module.exports = {
    fetchUsersWithConversationMeta,
    getUserProfileById,
    updateUserProfile,
    changeUserPassword
};
