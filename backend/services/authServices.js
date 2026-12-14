

// Authentication business logic: input validation, password hashing with bcryptjs, and JWT signing
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

// Simple regular expression to validate basic email structure (local@domain.tld)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ================= REGISTER USER =================

/**
 * Validates registration inputs, enforces unique email addresses, hashes the password,
 * creates the User document in MongoDB, and returns the user without the password field.
 */
const registerUser = async (name, email, password) => {

    // 1. Check required fields
    if (!name || !email || !password) {
        throw new AppError("Please provide all required fields", 400);
    }

    // 2. Check input types
    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        throw new AppError("Invalid input", 400);
    }

    // 3. Normalize name and email
    name = name.trim();
    email = email.trim().toLowerCase();

    if (!name || !email) {
        throw new AppError("Name and email cannot be empty", 400);
    }

    if (name.length < 2) {
        throw new AppError("Name must be at least 2 characters long", 400);
    }

    if (!EMAIL_REGEX.test(email)) {
        throw new AppError("Please provide a valid email address", 400);
    }

    // 4. Check password length
    if (password.length < 6) {
        throw new AppError("Password must be at least 6 characters long", 400);
    }

    // 5. Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw new AppError("User already exists with this email", 409);
    }

    // 6. Hash password using 10 salt rounds so plain-text passwords are never stored in MongoDB
    const hashedPassword = await bcrypt.hash(password, 10);

    // 7. Create new user
    const user = await User.create({
        name,
        email,
        password: hashedPassword
    });

    // 8. Convert Mongoose document to plain JS object and strip out the password property
    const { password: userPassword, ...userData } = user.toObject();

    return userData;
};


// ================= LOGIN USER =================

/**
 * Validates login credentials, compares the password against the stored bcrypt hash,
 * and returns the sanitized user object along with a signed JWT access token.
 */
const loginUser = async (email, password) => {

    // 1. Check required fields
    if (!email || !password) {
        throw new AppError("Please provide email and password", 400);
    }

    // 2. Check input types
    if (
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        throw new AppError("Invalid input", 400);
    }

    // 3. Normalize email
    email = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(email)) {
        throw new AppError("Please provide a valid email address", 400);
    }

    // 4. Find user by email
    const user = await User.findOne({ email });

    if (!user) {
        throw new AppError("Invalid email or password", 401);
    }

    // 5. Compare plain-text password against the hashed password stored in MongoDB
    const isPasswordCorrect = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordCorrect) {
        throw new AppError("Invalid email or password", 401);
    }

    // 6. Generate a signed JWT token containing the user's MongoDB ID as payload
    const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    // 7. Remove password from user data before sending it back to the client
    const { password: userPassword, ...userData } = user.toObject();

    // 8. Return user and token
    return {
        user: userData,
        token
    };
};


// ================= EXPORT FUNCTIONS =================

module.exports = { registerUser, loginUser };
