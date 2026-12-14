// Registers all per-socket real-time event listeners (messaging, typing, read receipts, deletion)
const mongoose = require("mongoose");
const {
    sendMessage,
    markMessagesRead,
    deleteMessage
} = require("../services/messageServices");

/**
 * Helper to return consistent error feedback: invokes the Socket.IO acknowledgment callback
 * if the client provided one, otherwise emits a "socketError" event directly to the socket.
 */
const sendAckOrError = (socket, callback, error, fallbackMessage) => {
    const message = error?.message || fallbackMessage || "Operation failed";
    const statusCode = error?.statusCode || 500;
    if (typeof callback === "function") {
        callback({ success: false, message, statusCode });
    } else {
        socket.emit("socketError", { message, statusCode });
    }
};

// Validates that incoming socket payloads are non-null plain objects
const isPlainObject = (val) => Boolean(val && typeof val === "object" && !Array.isArray(val));

/**
 * Attaches all real-time Chatly event handlers to an authenticated socket connection.
 * Every handler uses `socket.userId` (set during JWT auth) as the actor so clients cannot spoof sender IDs.
 */
const registerSocketHandlers = (io, socket, helpers) => {
    // Client requests the current list of online user IDs
    socket.on("getOnlineUsers", (callback) => {
        const onlineUsers = helpers.getOnlineUserIds();
        if (typeof callback === "function") {
            callback({ success: true, onlineUsers });
        } else {
            socket.emit("onlineUsers", onlineUsers);
        }
    });

    // Handles sending a one-to-one text message in real time
    socket.on("sendMessage", async (payload, callback) => {
        try {
            if (!isPlainObject(payload)) {
                return sendAckOrError(socket, callback, {
                    message: "Invalid message payload",
                    statusCode: 400
                });
            }

            const { receiverId, text, clientMessageId } = payload;

            // Validate, deduplicate (via clientMessageId), and save the message to MongoDB
            const { message, isDuplicate } = await sendMessage({
                senderId: socket.userId,
                receiverId,
                text,
                clientMessageId
            });

            if (!isDuplicate) {
                // Deliver the saved message to all active sessions of the recipient
                io.to(`user:${receiverId}`).emit("receiveMessage", message);
                // Also sync the message to the sender's other open tabs/devices (excluding this socket)
                socket.to(`user:${socket.userId}`).emit("receiveMessage", message);
            }

            // Confirm persistence to the sending socket via ack callback (or fallback event)
            if (typeof callback === "function") {
                callback({ success: true, message, isDuplicate });
            } else {
                socket.emit("messageSent", message);
            }
        } catch (error) {
            sendAckOrError(socket, callback, error, "Failed to send message");
        }
    });

    // Forwards "typing" indicator strictly to the intended conversation partner
    socket.on("typing", (payload) => {
        if (!isPlainObject(payload)) return;
        const { receiverId } = payload;
        if (
            !receiverId ||
            !mongoose.Types.ObjectId.isValid(receiverId) ||
            String(receiverId) === socket.userId
        ) {
            return;
        }
        io.to(`user:${receiverId}`).emit("userTyping", {
            senderId: socket.userId
        });
    });

    // Clears the "typing" indicator for the conversation partner when the user pauses or sends
    socket.on("stopTyping", (payload) => {
        if (!isPlainObject(payload)) return;
        const { receiverId } = payload;
        if (
            !receiverId ||
            !mongoose.Types.ObjectId.isValid(receiverId) ||
            String(receiverId) === socket.userId
        ) {
            return;
        }
        io.to(`user:${receiverId}`).emit("userStoppedTyping", {
            senderId: socket.userId
        });
    });

    // Marks all unread messages from `senderId` to the current user as "read" and notifies both sides
    socket.on("markAsRead", async (payload, callback) => {
        try {
            if (!isPlainObject(payload)) {
                return sendAckOrError(socket, callback, {
                    message: "Invalid read payload",
                    statusCode: 400
                });
            }

            const { senderId } = payload;
            const result = await markMessagesRead(socket.userId, senderId);

            if (result.messageIds.length > 0) {
                const eventData = {
                    readerId: socket.userId,
                    senderId: String(senderId),
                    messageIds: result.messageIds,
                    readAt: result.readAt
                };
                // Notify the sender (updates double-check read indicators) and sync the reader's other sessions
                io.to(`user:${senderId}`).emit("messagesRead", eventData);
                io.to(`user:${socket.userId}`).emit("messagesRead", eventData);
            }

            if (typeof callback === "function") {
                callback({ success: true, ...result });
            }
        } catch (error) {
            sendAckOrError(socket, callback, error, "Failed to mark messages as read");
        }
    });

    // Deletes a message after verifying sender ownership, then notifies both participants in real time
    socket.on("deleteMessage", async (payload, callback) => {
        try {
            if (!isPlainObject(payload)) {
                return sendAckOrError(socket, callback, {
                    message: "Invalid delete payload",
                    statusCode: 400
                });
            }

            const { messageId } = payload;
            const deleted = await deleteMessage(socket.userId, messageId);

            // Emit "messageDeleted" to both sender and receiver rooms so the bubble disappears everywhere
            io.to(`user:${deleted.senderId}`).emit("messageDeleted", deleted);
            io.to(`user:${deleted.receiverId}`).emit("messageDeleted", deleted);

            if (typeof callback === "function") {
                callback({ success: true, ...deleted });
            }
        } catch (error) {
            sendAckOrError(socket, callback, error, "Failed to delete message");
        }
    });
};

module.exports = registerSocketHandlers;
