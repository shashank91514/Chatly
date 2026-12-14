
// Import jsonwebtoken to verify JWT access tokens sent by clients
const jwt = require("jsonwebtoken");

/**
 * Express authentication middleware that protects private API routes.
 * Reads the "Authorization: Bearer <token>" header, verifies the JWT signature and expiry,
 * and attaches `req.userId` for downstream controllers.
 */
const authMiddleware = (req, res, next) => {

    // 1. Get authorization header
    const authHeader = req.headers.authorization;

    // 2. Check whether token exists and follows the standard "Bearer <token>" format
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401);
        return next(new Error("Authentication token is required"));
    }

    // 3. Extract the raw JWT string after "Bearer "
    const token = authHeader.split(" ")[1];

    try {

        // 4. Verify JWT token signature and expiration using the server secret
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // 5. Store the authenticated user's ID on the request object for controllers to use
        req.userId = decoded.id;

        // 6. Continue to next middleware/controller
        next();

    } catch (error) {
        // Forward a 401 Unauthorized error if the token was tampered with or has expired
        res.status(401);
        next(new Error("Invalid or expired token"));
    }
};

module.exports = authMiddleware;
