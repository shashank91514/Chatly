// Messaging business logic: saving messages, fetching private history, delivery/read receipts, and authorized deletion
const mongoose = require("mongoose");
const Message = require("../models/Message");
const User = require("../models/User");
const AppError = require("../utils/AppError");
// Used to check if the recipient currently has active socket connections for immediate "delivered" status
const { isUserOnline } = require("../sockets/socketState");

// Helper to ensure MongoDB ObjectIds are valid before querying the database
const validateObjectId = (id, label = "ID") => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label}`, 400);
    }
};

/**
 * Validates and persists a one-to-one message in MongoDB.
 * Uses `clientMessageId` for idempotency so socket retries never create duplicate messages,
 * and sets initial status to "delivered" if the recipient is already online (or "sent" if offline).
 */
const sendMessage = async ({ senderId, receiverId, text, clientMessageId }) => {
    validateObjectId(senderId, "sender ID");
    validateObjectId(receiverId, "receiver ID");

    if (String(senderId) === String(receiverId)) {
        throw new AppError("You cannot send a message to yourself", 400);
    }

    if (typeof text !== "string" || !text.trim()) {
        throw new AppError("Message text cannot be empty", 400);
    }

    const trimmedText = text.trim();
    if (trimmedText.length > 2000) {
        throw new AppError("Message cannot exceed 2000 characters", 400);
    }

    const receiver = await User.findById(receiverId).select("_id");
    if (!receiver) {
        throw new AppError("Recipient user not found", 404);
    }

    const normalizedClientId =
        typeof clientMessageId === "string" && clientMessageId.trim()
            ? clientMessageId.trim()
            : undefined;

    // Check if a message with the same clientMessageId was already saved by this sender (duplicate protection)
    if (normalizedClientId) {
        const existing = await Message.findOne({
            sender: senderId,
            clientMessageId: normalizedClientId
        }).lean();

        if (existing) {
            return { message: existing, isDuplicate: true };
        }
    }

    // Check online status in memory to decide initial delivery status
    const receiverOnline = isUserOnline(receiverId);
    const now = new Date();

    try {
        const created = await Message.create({
            sender: senderId,
            receiver: receiverId,
            text: trimmedText,
            status: receiverOnline ? "delivered" : "sent",
            deliveredAt: receiverOnline ? now : null,
            clientMessageId: normalizedClientId
        });

        return { message: created.toObject(), isDuplicate: false };
    } catch (error) {
        // Handle race conditions where two identical requests pass the findOne check simultaneously
        if (error.code === 11000 && normalizedClientId) {
            const existing = await Message.findOne({
                sender: senderId,
                clientMessageId: normalizedClientId
            }).lean();
            if (existing) {
                return { message: existing, isDuplicate: true };
            }
        }
        throw error;
    }
};

/**
 * Fetches private conversation history strictly between currentUserId and partnerId.
 * Queries newest messages first for pagination, then reverses them so the UI renders oldest-to-newest.
 */
const getConversationHistory = async (currentUserId, partnerId, { page = 1, limit = 100 } = {}) => {
    validateObjectId(currentUserId, "user ID");
    validateObjectId(partnerId, "conversation user ID");

    const partner = await User.findById(partnerId).select("-password").lean();
    if (!partner) {
        throw new AppError("User not found", 404);
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));
    const skip = (parsedPage - 1) * parsedLimit;

    const query = {
        $or: [
            { sender: currentUserId, receiver: partnerId },
            { sender: partnerId, receiver: currentUserId }
        ]
    };

    const [messagesDesc, total] = await Promise.all([
        Message.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parsedLimit)
            .lean(),
        Message.countDocuments(query)
    ]);

    return {
        partner,
        messages: messagesDesc.reverse(),
        pagination: {
            total,
            page: parsedPage,
            limit: parsedLimit,
            pages: Math.ceil(total / parsedLimit) || 1
        }
    };
};

/**
 * Called when a user connects or reconnects via Socket.IO.
 * Transitions any messages addressed to `userId` with status "sent" -> "delivered",
 * grouped by sender so each sender can be notified via "messagesDelivered".
 */
const markMessagesDeliveredForUser = async (userId) => {
    validateObjectId(userId, "user ID");

    const pending = await Message.find({
        receiver: userId,
        status: "sent"
    })
        .select("_id sender")
        .lean();

    if (pending.length === 0) {
        return [];
    }

    const now = new Date();
    const messageIds = pending.map((m) => m._id);

    await Message.updateMany(
        { _id: { $in: messageIds }, status: "sent" },
        { $set: { status: "delivered", deliveredAt: now } }
    );

    const bySender = new Map();
    for (const msg of pending) {
        const senderStr = msg.sender.toString();
        if (!bySender.has(senderStr)) {
            bySender.set(senderStr, []);
        }
        bySender.get(senderStr).push(msg._id.toString());
    }

    return Array.from(bySender.entries()).map(([senderId, ids]) => ({
        senderId,
        receiverId: String(userId),
        messageIds: ids,
        deliveredAt: now
    }));
};

/**
 * Marks all messages from `senderId` to `currentUserId` that are not yet "read" as "read",
 * filling in `deliveredAt` if the message jumped straight from "sent" to "read".
 */
const markMessagesRead = async (currentUserId, senderId) => {
    validateObjectId(currentUserId, "user ID");
    validateObjectId(senderId, "sender ID");

    const unread = await Message.find({
        sender: senderId,
        receiver: currentUserId,
        status: { $ne: "read" }
    })
        .select("_id deliveredAt")
        .lean();

    if (unread.length === 0) {
        return { messageIds: [], readAt: null };
    }

    const now = new Date();
    const allIds = unread.map((m) => m._id);
    const missingDeliveredIds = unread.filter((m) => !m.deliveredAt).map((m) => m._id);

    if (missingDeliveredIds.length > 0) {
        await Message.updateMany(
            { _id: { $in: missingDeliveredIds } },
            { $set: { deliveredAt: now } }
        );
    }

    await Message.updateMany(
        { _id: { $in: allIds } },
        { $set: { status: "read", readAt: now } }
    );

    return {
        messageIds: allIds.map((id) => id.toString()),
        readAt: now
    };
};

/**
 * Deletes a message by ID after verifying that `currentUserId` is the original sender.
 * Returns messageId, senderId, and receiverId so Socket.IO can notify both participants.
 */
const deleteMessage = async (currentUserId, messageId) => {
    validateObjectId(messageId, "message ID");

    const message = await Message.findById(messageId);
    if (!message) {
        throw new AppError("Message not found", 404);
    }

    // Authorization check: prevent recipients or unrelated users from deleting someone else's message
    if (message.sender.toString() !== String(currentUserId)) {
        throw new AppError("You are not authorized to delete this message", 403);
    }

    const senderId = message.sender.toString();
    const receiverId = message.receiver.toString();

    await Message.deleteOne({ _id: message._id });

    return {
        messageId: message._id.toString(),
        senderId,
        receiverId
    };
};

module.exports = {
    sendMessage,
    getConversationHistory,
    markMessagesDeliveredForUser,
    markMessagesRead,
    deleteMessage
};
