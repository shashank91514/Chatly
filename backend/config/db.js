// Import Mongoose to connect and interact with MongoDB using schemas and models
const mongoose = require("mongoose");

/**
 * Connects the Node.js application to MongoDB using the MONGO_URI environment variable.
 * If the connection fails, the error is logged and the server exits immediately
 * because the app cannot run without its database.
 */
const connectDB = async () => {
    try {
        // Connect to MongoDB Atlas or local MongoDB using the secret URI from .env
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected successfully");
    }
    catch (error) {
        console.error("MongoDB connection failed:", error.message);
        // Exit with failure code 1 so process managers know startup failed
        process.exit(1);
    }
};

module.exports = connectDB;