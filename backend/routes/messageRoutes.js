// Express router for one-to-one messaging REST endpoints
const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
    getMessages,
    createMessage,
    markAsRead,
    removeMessage
} = require("../controllers/messageController");

const router = express.Router();

// Require a valid JWT token for all message routes
router.use(authMiddleware);

// GET /api/messages/:userId — Fetch conversation history with :userId and mark incoming messages read
router.get("/:userId", getMessages);
// POST /api/messages — HTTP fallback endpoint to send and persist a message
router.post("/", createMessage);
// PATCH /api/messages/:userId/read — Explicitly mark all unread messages from :userId as read
router.patch("/:userId/read", markAsRead);
// DELETE /api/messages/:messageId — Delete a message (only allowed for the original sender)
router.delete("/:messageId", removeMessage);

module.exports = router;
