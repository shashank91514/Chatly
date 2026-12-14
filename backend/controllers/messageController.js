// Message service functions for DB persistence, history, read receipts, and deletion
const {
    sendMessage,
    getConversationHistory,
    markMessagesRead,
    deleteMessage
} = require("../services/messageServices");
// Access the active Socket.IO server instance to push real-time updates from HTTP endpoints
const { getIO } = require("../sockets/socket");

/**
 * GET /api/messages/:userId
 * Fetches one-to-one message history with the specified partner, marks any unread incoming
 * messages as "read", and notifies the sender in real time via Socket.IO.
 */
const getMessages = async (req, res, next) => {
    try {
        const { userId: partnerId } = req.params;
        const { page = 1, limit = 100 } = req.query;

        // Fetch ordered chat history between req.userId and partnerId
        const history = await getConversationHistory(req.userId, partnerId, {
            page,
            limit
        });

        // Opening the chat marks unread messages sent by partnerId as "read"
        const readResult = await markMessagesRead(req.userId, partnerId);

        if (readResult.messageIds.length > 0) {
            // Update the returned message objects in-memory so the caller gets the new "read" status immediately
            const readIdSet = new Set(readResult.messageIds);
            history.messages = history.messages.map((msg) =>
                readIdSet.has(msg._id.toString())
                    ? { ...msg, status: "read", readAt: readResult.readAt }
                    : msg
            );

            // Broadcast read receipt to both participants' active socket rooms (updates sender's checkmarks)
            const io = getIO();
            if (io) {
                const eventData = {
                    readerId: String(req.userId),
                    senderId: String(partnerId),
                    messageIds: readResult.messageIds,
                    readAt: readResult.readAt
                };
                io.to(`user:${partnerId}`).emit("messagesRead", eventData);
                io.to(`user:${req.userId}`).emit("messagesRead", eventData);
            }
        }

        res.status(200).json({
            success: true,
            ...history
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/messages
 * HTTP endpoint to send a message (useful as a fallback when Socket.IO is temporarily disconnected).
 * Saves to MongoDB and emits "receiveMessage" to both participants if not a duplicate.
 */
const createMessage = async (req, res, next) => {
    try {
        const { receiverId, text, clientMessageId } = req.body || {};

        const { message, isDuplicate } = await sendMessage({
            senderId: req.userId,
            receiverId,
            text,
            clientMessageId
        });

        // Only emit real-time event if this is a newly created message (prevents duplicate UI entries)
        if (!isDuplicate) {
            const io = getIO();
            if (io) {
                io.to(`user:${receiverId}`).emit("receiveMessage", message);
                io.to(`user:${req.userId}`).emit("receiveMessage", message);
            }
        }

        // Return 200 if it was an idempotent duplicate retry, or 201 when newly created
        res.status(isDuplicate ? 200 : 201).json({
            success: true,
            message,
            isDuplicate
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/messages/:userId/read
 * Marks all unread messages from :userId to the current user as read and emits "messagesRead".
 */
const markAsRead = async (req, res, next) => {
    try {
        const { userId: senderId } = req.params;
        const result = await markMessagesRead(req.userId, senderId);

        if (result.messageIds.length > 0) {
            const io = getIO();
            if (io) {
                const eventData = {
                    readerId: String(req.userId),
                    senderId: String(senderId),
                    messageIds: result.messageIds,
                    readAt: result.readAt
                };
                io.to(`user:${senderId}`).emit("messagesRead", eventData);
                io.to(`user:${req.userId}`).emit("messagesRead", eventData);
            }
        }

        res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/messages/:messageId
 * Deletes a message if the authenticated user is its sender, then broadcasts "messageDeleted"
 * to both conversation participants so their UIs remove the message immediately.
 */
const removeMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const deleted = await deleteMessage(req.userId, messageId);

        const io = getIO();
        if (io) {
            io.to(`user:${deleted.senderId}`).emit("messageDeleted", deleted);
            io.to(`user:${deleted.receiverId}`).emit("messageDeleted", deleted);
        }

        res.status(200).json({
            success: true,
            message: "Message deleted successfully",
            ...deleted
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMessages,
    createMessage,
    markAsRead,
    removeMessage
};
