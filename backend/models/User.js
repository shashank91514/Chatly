// Import Mongoose to define the User collection schema and model
const mongoose = require("mongoose");

/**
 * User Schema: stores account credentials, profile details, and real-time presence metadata.
 * `timestamps: true` automatically manages `createdAt` and `updatedAt` fields.
 */
const userSchema = new mongoose.Schema({
    // Display name shown in the chat list, chat header, and profile page
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
        minlength: [2, "Name must be at least 2 characters long"],
        maxlength: [60, "Name cannot exceed 60 characters"]
    },

    // Unique login email, always trimmed and stored in lowercase for consistent lookups
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        trim: true,
        lowercase: true
    },

    // Hashed password generated with bcryptjs (never stored or returned in plain text)
    password: {
        type: String,
        required: [true, "Password is required"]
    },

    // Short user status or bio shown in profiles and search results
    bio: {
        type: String,
        trim: true,
        maxlength: [200, "Bio cannot exceed 200 characters"],
        default: ""
    },

    // Tracks whether the user currently has at least one active Socket.IO connection
    isOnline: {
        type: Boolean,
        default: false
    },

    // Timestamp recorded when the user disconnects their last active socket session
    lastSeen: {
        type: Date,
        default: Date.now
    }
},
    {
        timestamps: true
    }
);

// Create and export the Mongoose User model backed by the "users" collection
const User = mongoose.model("User",userSchema);

module.exports = User;