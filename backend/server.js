
// Core server dependencies: Express for HTTP APIs, http to attach Socket.IO, and cors for cross-origin access
const express = require("express");
const http = require("http");
const cors = require("cors");

// Load environment variables from backend/.env into process.env before importing modules that read them
require("dotenv").config();

// Internal application modules: database connection, error handler, route groups, User model, and Socket.IO setup
const connectDB = require("./config/db");
const errorMiddleware = require("./middleware/errorMiddleware");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const messageRoutes = require("./routes/messageRoutes");
const User = require("./models/User");
const { initSocket } = require("./sockets/socket");

// Create the main Express application instance
const app = express();

// Parse comma-separated allowed frontend URLs from CLIENT_URL (supports dev and production origins)
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Middleware
// Configure CORS so only trusted frontend origins (plus non-browser tools with no Origin header) can access the API
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
  })
);
// Automatically parse incoming JSON request bodies into req.body
app.use(express.json());

// Routes
// Mount feature route groups under clean REST API prefixes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// Health & test routes
// Lightweight health endpoint useful for deployment platforms and uptime checks
app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, status: "ok" });
});

// Root check route to confirm the Express server is reachable
app.get("/", (req, res) => {
  res.send("Chatly is running");
});

// 404 handler
// Runs when no route above matched the incoming URL, forwarding a 404 error to errorMiddleware
app.use((req, res, next) => {
  res.status(404);
  next(new Error("Route not found"));
});

// Error handling middleware
// Centralized Express error handler (must be registered after all routes)
app.use(errorMiddleware);

// Create HTTP server
// Wrap Express in a native Node HTTP server so both HTTP REST routes and Socket.IO share the same port
const server = http.createServer(app);
// Attach Socket.IO to the HTTP server using the same CORS origin list
initSocket(server, allowedOrigins);

// Start server
const PORT = process.env.PORT || 5000;

/**
 * Validates required environment variables, connects to MongoDB, resets stale online flags,
 * and starts listening for HTTP and WebSocket traffic.
 */
const startServer = async () => {
  // Fail fast if critical configuration secrets are missing from .env
  if (!process.env.MONGO_URI) {
    console.error("Missing required environment variable: MONGO_URI");
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error("Missing required environment variable: JWT_SECRET");
    process.exit(1);
  }

  // Establish MongoDB connection before accepting incoming requests
  await connectDB();
  // Reset any users left marked online from an abrupt previous server shutdown
  await User.updateMany({ isOnline: true }, { isOnline: false, lastSeen: new Date() });

  // Handle server-level startup errors (such as another process already using PORT)
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Stop the existing server or change PORT in .env.`);
    } else {
      console.error("Server error:", err.message);
    }
    process.exit(1);
  });

  // Start accepting requests on the configured port
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
