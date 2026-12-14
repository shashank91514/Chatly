// Singleton Socket.IO client manager: handles JWT-authenticated connection, reconnection, and cleanup
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

// Hold a single shared socket instance across the React app
let socket = null;

/**
 * Connects (or reconnects) the Socket.IO client using the user's JWT token in `auth.token`.
 * Reuses the existing socket instance if already created so duplicate connections are avoided.
 */
export const connectSocket = (token) => {
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  // Create a new Socket.IO client with automatic reconnection enabled
  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000
  });

  return socket;
};

/** Returns the active Socket.IO client instance (or null if not connected) */
export const getSocket = () => socket;

/** Removes all event listeners and closes the socket connection on logout */
export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};
