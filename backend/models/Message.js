// Import Mongoose to define the Message collection schema and indexes
const mongoose = require("mongoose");

/**
 * Message Schema: represents a single one-to-one text message between two users,
 * including delivery/read status tracking and deduplication support.
 */
const messageSchema = new mongoose.Schema(
    {
        // Reference to the User who sent the message
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Reference to the intended recipient User
        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Plain-text message content (trimmed, max 2000 characters)
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: [2000, "Message cannot exceed 2000 characters"]
        },

        // Lifecycle status: "sent" (saved), "delivered" (recipient online/received), "read" (opened by recipient)
        status: {
            type: String,
            enum: ["sent", "delivered", "read"],
            default: "sent"
        },

        // Optional client-generated UUID used to prevent duplicate DB records on socket retries/reconnects
        clientMessageId: {
            type: String,
            trim: true,
            default: undefined
        },

        // Timestamp when the message reached "delivered" status
        deliveredAt: {
            type: Date,
            default: null
        },

        // Timestamp when the recipient read the message
        readAt: {
            type: Date,
            default: null
        }
    },
    {
        // Automatically adds createdAt and updatedAt timestamps
        timestamps: true
    }
);

// Compound index to speed up fetching ordered one-to-one conversation history
messageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });
// Index to speed up unread count and pending-delivery queries for a recipient
messageSchema.index({ receiver: 1, status: 1 });
// Sparse unique index ensuring a sender cannot insert two messages with the same clientMessageId
messageSchema.index(
    { sender: 1, clientMessageId: 1 },
    { unique: true, sparse: true }
);

// Create and export the Message model backed by the "messages" collection
const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
