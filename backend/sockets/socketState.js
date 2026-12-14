/**
 * In-memory map tracking active Socket.IO connections per user:
 *   Map<userId: string, Set<socketId: string>>
 * Using a Set per user lets a single user stay connected from multiple browser tabs/devices
 * without marking them offline when only one tab closes.
 * Stored in its own module so services and socket handlers can share presence state without circular imports.
 */
const userSockets = new Map();

/**
 * Registers a newly connected socket ID for a user.
 * Returns true if this was the user's first active socket (meaning they just transitioned from offline to online).
 */
const addUserSocket = (userId, socketId) => {
    const key = String(userId);
    if (!userSockets.has(key)) {
        userSockets.set(key, new Set());
    }
    const sockets = userSockets.get(key);
    const wasOffline = sockets.size === 0;
    sockets.add(socketId);
    return wasOffline;
};

/**
 * Removes a disconnected socket ID for a user.
 * Returns true only when the user's last remaining socket disconnects (meaning they are now truly offline).
 */
const removeUserSocket = (userId, socketId) => {
    const key = String(userId);
    const sockets = userSockets.get(key);
    if (!sockets) return false;
    sockets.delete(socketId);
    if (sockets.size === 0) {
        userSockets.delete(key);
        return true;
    }
    return false;
};

// Returns an array of active socket IDs currently belonging to the given user
const getSocketIdsForUser = (userId) => {
    const sockets = userSockets.get(String(userId));
    return sockets ? Array.from(sockets) : [];
};

// Checks whether the user currently has at least one active Socket.IO connection
const isUserOnline = (userId) => {
    const sockets = userSockets.get(String(userId));
    return Boolean(sockets && sockets.size > 0);
};

// Returns an array of all user IDs that are currently online
const getOnlineUserIds = () => Array.from(userSockets.keys());

module.exports = {
    addUserSocket,
    removeUserSocket,
    getSocketIdsForUser,
    isUserOnline,
    getOnlineUserIds
};
