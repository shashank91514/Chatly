/**
 * Custom operational error class that attaches an HTTP statusCode (e.g. 400, 401, 403, 404, 409)
 * to standard JavaScript Error objects so services can communicate exact error statuses
 * to the centralized errorMiddleware.
 */
class AppError extends Error {
    constructor(message, statusCode = 500) {
        // Call the built-in Error constructor with the user-friendly message
        super(message);
        // HTTP status code that errorMiddleware will send in the response
        this.statusCode = statusCode;
        // Marks this as an expected application/validation error rather than an unexpected bug
        this.isOperational = true;
        // Exclude this constructor frame from the stack trace for cleaner debugging
        Error.captureStackTrace(this, this.constructor);
    }
}

module.exports = AppError;
