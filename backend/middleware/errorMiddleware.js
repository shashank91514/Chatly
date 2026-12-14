/**
 * Centralized Express error-handling middleware (identified by its 4 parameters: err, req, res, next).
 * Converts AppError, Mongoose, and JWT errors into consistent JSON responses with proper HTTP status codes.
 */
const errorMiddleware = (err, req, res, next) => {
    // Prefer an explicit err.statusCode, otherwise use a non-200 response status or default to 500
    let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
    let message = err.message || "Internal server error";

    // Handle invalid MongoDB ObjectId values passed in route params (e.g. /api/users/invalid-id)
    if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource identifier";
    // Handle MongoDB unique index violations (error code 11000), such as duplicate email registration
    } else if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyPattern || {})[0] || "field";
        message = `Duplicate value for ${field}`;
    // Handle Mongoose schema validation failures by joining all field error messages
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
    // Handle invalid or expired JWT errors
    } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired token";
    }

    // Send standardized error JSON without leaking internal stack traces
    res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorMiddleware;
