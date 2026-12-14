// Socket.IO server initialization, JWT handshake authentication, and real-time online/offline presence tracking
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const registerSocketHandlers = require("./socketHandlers");
const {
    addUserSocket,
    removeUserSocket,
    getSocketIdsForUser,
    isUserOnline,
    getOnlineUserIds
} = require("./socketState");
const { markMessagesDeliveredForUser } = require("../services/messageServices");

// Module-level reference to the initialized Socket.IO server so HTTP controllers can also emit events
let ioInstance = null;

// Getter used by messageController to emit real-time events from REST endpoints
const getIO = () => ioInstance;

/**
 * Attaches Socket.IO to the Node HTTP server, enforces JWT authentication on every socket handshake,
 * tracks multi-session user presence, delivers offline messages on connect, and broadcasts disconnects.
 */
const initSocket = (httpServer, allowedOrigins = []) => {
    // Initialize Socket.IO with CORS settings matching our allowed frontend origins
    ioInstance = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
                    return callback(null, true);
                }
                return callback(new Error("Not allowed by CORS"));
            },
            credentials: true
        }
    });

    // Socket.IO authentication middleware: runs before "connection" to block unauthorized clients
    ioInstance.use(async (socket, next) => {
        try {
            // Read JWT either from handshake `auth.token` (browser client) or `Authorization: Bearer ...` header
            const authHeader = socket.handshake.headers?.authorization;
            const bearerToken =
                typeof authHeader === "string" && authHeader.startsWith("Bearer ")
                    ? authHeader.split(" ")[1]
                    : null;
            const token = socket.handshake.auth?.token || bearerToken;

            if (!token || typeof token !== "string") {
                return next(new Error("Authentication token is required"));
            }

            // Verify token signature and ensure the referenced user still exists in MongoDB
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select("_id name email");

            if (!user) {
                return next(new Error("User not found"));
            }

            // Bind verified user identity onto the socket object so users can never impersonate others
            socket.userId = user._id.toString();
            socket.user = {
                _id: user._id.toString(),
                name: user.name,
                email: user.email
            };

            return next();
        } catch (error) {
            return next(new Error("Invalid or expired token"));
        }
    });

    // Runs whenever an authenticated client establishes a WebSocket/polling connection
    ioInstance.on("connection", async (socket) => {
        const userId = socket.userId;
        // Join a personal room named "user:<userId>" so emitting to all tabs of a user takes one io.to() call
        socket.join(`user:${userId}`);

        // Register event listeners immediately (before async DB awaits) so early client emits are never missed
        registerSocketHandlers(ioInstance, socket, {
            getSocketIdsForUser,
            isUserOnline,
            getOnlineUserIds
        });

        // Track this socket ID; returns true only if this is the user's first open session
        const wasOffline = addUserSocket(userId, socket.id);

        if (wasOffline) {
            try {
                // Persist online flag in MongoDB and notify all other connected users
                await User.findByIdAndUpdate(userId, { isOnline: true });
                socket.broadcast.emit("userOnline", {
                    userId,
                    isOnline: true
                });
            } catch (error) {
                console.error("Failed to mark user online:", error.message);
            }
        }

        // Transition any pending "sent" messages to "delivered" when user connects/reconnects
        try {
            const deliveryBatches = await markMessagesDeliveredForUser(userId);
            for (const batch of deliveryBatches) {
                // Notify each original sender in real time that their offline messages were delivered
                ioInstance.to(`user:${batch.senderId}`).emit("messagesDelivered", {
                    receiverId: batch.receiverId,
                    messageIds: batch.messageIds,
                    deliveredAt: batch.deliveredAt
                });
            }
        } catch (error) {
            console.error("Failed to mark pending messages delivered:", error.message);
        }

        // Send the current list of online user IDs to this newly connected socket
        socket.emit("onlineUsers", getOnlineUserIds());

        // Handle socket disconnect (tab closed, logout, or network drop)
        socket.on("disconnect", async () => {
            // Only mark offline in DB and broadcast "userOffline" if the user's last active socket closed
            const wentOffline = removeUserSocket(userId, socket.id);

            if (wentOffline) {
                const lastSeen = new Date();
                try {
                    await User.findByIdAndUpdate(userId, {
                        isOnline: false,
                        lastSeen
                    });
                    ioInstance.emit("userOffline", {
                        userId,
                        isOnline: false,
                        lastSeen
                    });
                } catch (error) {
                    console.error("Failed to mark user offline:", error.message);
                }
            }
        });
    });

    return ioInstance;
};

module.exports = {
    initSocket,
    getIO,
    getSocketIdsForUser,
    isUserOnline,
    getOnlineUserIds
};
