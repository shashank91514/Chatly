/**
 * End-to-end automated integration test suite for Chatly's backend REST APIs and Socket.IO events.
 * Uses an isolated in-memory MongoDB instance (via mongodb-memory-server) and real Socket.IO clients
 * so all 19 scenarios can be verified safely without touching production data.
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const http = require("http");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { io: Client } = require("socket.io-client");

const authRoutes = require("../routes/authRoutes");
const userRoutes = require("../routes/userRoutes");
const messageRoutes = require("../routes/messageRoutes");
const errorMiddleware = require("../middleware/errorMiddleware");
const { initSocket, isUserOnline, getSocketIdsForUser } = require("../sockets/socket");
const Message = require("../models/Message");

// Helper that performs HTTP requests using Node's built-in http module and parses JSON responses
const request = (baseUrl, method, urlPath, body, token) =>
    new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : null;
        const headers = {};
        if (data) {
            headers["Content-Type"] = "application/json";
            headers["Content-Length"] = Buffer.byteLength(data);
        }
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }
        const req = http.request(`${baseUrl}${urlPath}`, { method, headers }, (res) => {
            let raw = "";
            res.on("data", (chunk) => (raw += chunk));
            res.on("end", () => {
                try {
                    resolve({ status: res.statusCode, body: JSON.parse(raw) });
                } catch {
                    resolve({ status: res.statusCode, body: raw });
                }
            });
        });
        req.on("error", reject);
        if (data) req.write(data);
        req.end();
    });

// Helper that creates an authenticated Socket.IO client and resolves once connected (or rejects on auth failure)
const connectSocket = (url, token, opts = {}) =>
    new Promise((resolve, reject) => {
        const socket = Client(url, {
            auth: token ? { token } : undefined,
            transports: ["websocket"],
            reconnection: false,
            ...opts
        });
        const timer = setTimeout(() => {
            socket.disconnect();
            reject(new Error("Socket connection timed out"));
        }, 5000);
        socket.on("connect", () => {
            clearTimeout(timer);
            resolve(socket);
        });
        socket.on("connect_error", (err) => {
            clearTimeout(timer);
            socket.disconnect();
            reject(err);
        });
    });

/**
 * Boots a temporary Express + Socket.IO test server against an in-memory MongoDB database
 * and executes all authentication, user management, presence, messaging, receipt, and deletion tests.
 */
async function runTests() {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test_chatly_jwt_secret_key";
    process.env.JWT_EXPIRES_IN = "7d";

    const systemBinaryCandidates = [
        "C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe",
        "C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe"
    ];
    const systemBinary = systemBinaryCandidates.find((p) => fs.existsSync(p));
    const mongoServer = await MongoMemoryServer.create(
        systemBinary ? { binary: { systemBinary } } : undefined
    );
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    const app = express();
    app.use(cors());
    app.use(express.json());
    app.use("/api/auth", authRoutes);
    app.use("/api/users", userRoutes);
    app.use("/api/messages", messageRoutes);
    app.use((req, res, next) => {
        res.status(404);
        next(new Error("Route not found"));
    });
    app.use(errorMiddleware);

    const server = http.createServer(app);
    initSocket(server, ["http://localhost:5173"]);

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    let sockA1, sockA2, sockB, sockC;

    try {
        // 1 & 2. Register users + prevent duplicate registration
        const regA = await request(baseUrl, "POST", "/api/auth/register", {
            name: "Alice Vance",
            email: "alice@chatly.dev",
            password: "password123"
        });
        assert.strictEqual(regA.status, 201);
        assert.strictEqual(regA.body.user.password, undefined);

        const regB = await request(baseUrl, "POST", "/api/auth/register", {
            name: "Bob Mercer",
            email: "bob@chatly.dev",
            password: "password123"
        });
        assert.strictEqual(regB.status, 201);

        const regC = await request(baseUrl, "POST", "/api/auth/register", {
            name: "Carol Lin",
            email: "carol@chatly.dev",
            password: "password123"
        });
        assert.strictEqual(regC.status, 201);

        const dupReg = await request(baseUrl, "POST", "/api/auth/register", {
            name: "Alice Dup",
            email: "alice@chatly.dev",
            password: "password123"
        });
        assert.strictEqual(dupReg.status, 409);

        // 3 & 4. Login valid & reject invalid credentials
        const badLogin = await request(baseUrl, "POST", "/api/auth/login", {
            email: "alice@chatly.dev",
            password: "wrong"
        });
        assert.strictEqual(badLogin.status, 401);

        const loginA = await request(baseUrl, "POST", "/api/auth/login", {
            email: "alice@chatly.dev",
            password: "password123"
        });
        assert.strictEqual(loginA.status, 200);
        assert.ok(loginA.body.token);
        const tokenA = loginA.body.token;
        const userAId = loginA.body.user._id;

        const loginB = await request(baseUrl, "POST", "/api/auth/login", {
            email: "bob@chatly.dev",
            password: "password123"
        });
        const tokenB = loginB.body.token;
        const userBId = loginB.body.user._id;

        const loginC = await request(baseUrl, "POST", "/api/auth/login", {
            email: "carol@chatly.dev",
            password: "password123"
        });
        const tokenC = loginC.body.token;
        const userCId = loginC.body.user._id;

        // 5, 6, 7. Protected routes: valid, missing, invalid/expired JWT
        const noAuth = await request(baseUrl, "GET", "/api/users/me");
        assert.strictEqual(noAuth.status, 401);

        const invalidAuth = await request(baseUrl, "GET", "/api/users/me", null, "bad.token.here");
        assert.strictEqual(invalidAuth.status, 401);

        const expiredToken = jwt.sign({ id: userAId }, process.env.JWT_SECRET, { expiresIn: "-5s" });
        const expAuth = await request(baseUrl, "GET", "/api/users/me", null, expiredToken);
        assert.strictEqual(expAuth.status, 401);

        const meRes = await request(baseUrl, "GET", "/api/users/me", null, tokenA);
        assert.strictEqual(meRes.status, 200);
        assert.strictEqual(meRes.body.user.email, "alice@chatly.dev");
        assert.strictEqual(meRes.body.user.password, undefined);

        // 8. Fetch and search users + update profile
        const allUsers = await request(baseUrl, "GET", "/api/users", null, tokenA);
        assert.strictEqual(allUsers.status, 200);
        assert.strictEqual(allUsers.body.users.length, 2);
        assert.ok(allUsers.body.users.every((u) => u._id !== userAId && u.password === undefined));

        const searchUsers = await request(baseUrl, "GET", "/api/users/search?q=Bob", null, tokenA);
        assert.strictEqual(searchUsers.status, 200);
        assert.strictEqual(searchUsers.body.users.length, 1);
        assert.strictEqual(searchUsers.body.users[0]._id, userBId);

        const updateProfile = await request(
            baseUrl,
            "PUT",
            "/api/users/me",
            { name: "Alice V.", bio: "Design & engineering" },
            tokenA
        );
        assert.strictEqual(updateProfile.status, 200);
        assert.strictEqual(updateProfile.body.user.bio, "Design & engineering");

        // 9. Socket auth & multi-session online/offline
        await assert.rejects(() => connectSocket(baseUrl, null), /Authentication token is required/);
        await assert.rejects(() => connectSocket(baseUrl, "bad.token"), /Invalid or expired token/);

        sockA1 = await connectSocket(baseUrl, tokenA);
        const onlineBPromise = new Promise((resolve) => sockA1.once("userOnline", resolve));
        sockB = await connectSocket(baseUrl, tokenB);
        const onlineB = await onlineBPromise;
        assert.strictEqual(onlineB.userId, userBId);

        sockA2 = await connectSocket(baseUrl, tokenA);
        assert.strictEqual(getSocketIdsForUser(userAId).length, 2);

        // 10 & 11. Send & receive real-time message + MongoDB save + duplicate prevention
        const receiveBPromise = new Promise((resolve) => sockB.once("receiveMessage", resolve));
        const receiveA2Promise = new Promise((resolve) => sockA2.once("receiveMessage", resolve));
        const ack1 = await new Promise((resolve) =>
            sockA1.emit(
                "sendMessage",
                { receiverId: userBId, text: "Hi Bob, welcome to Chatly!", clientMessageId: "cmsg-1" },
                resolve
            )
        );
        assert.strictEqual(ack1.success, true);
        assert.strictEqual(ack1.message.status, "delivered");
        const msgId1 = ack1.message._id;

        const [recvB, recvA2] = await Promise.all([receiveBPromise, receiveA2Promise]);
        assert.strictEqual(recvB.text, "Hi Bob, welcome to Chatly!");
        assert.strictEqual(recvA2._id, msgId1);

        const dupAck = await new Promise((resolve) =>
            sockA1.emit(
                "sendMessage",
                { receiverId: userBId, text: "Hi Bob, welcome to Chatly!", clientMessageId: "cmsg-1" },
                resolve
            )
        );
        assert.strictEqual(dupAck.success, true);
        assert.strictEqual(dupAck.isDuplicate, true);

        // 14. Typing indicator
        const typingPromise = new Promise((resolve) => sockA1.once("userTyping", resolve));
        sockB.emit("typing", { receiverId: userAId });
        const typingEvt = await typingPromise;
        assert.strictEqual(typingEvt.senderId, userBId);

        const stopTypingPromise = new Promise((resolve) => sockA1.once("userStoppedTyping", resolve));
        sockB.emit("stopTyping", { receiverId: userAId });
        const stopTypingEvt = await stopTypingPromise;
        assert.strictEqual(stopTypingEvt.senderId, userBId);

        // 15. Read receipt
        const readPromise = new Promise((resolve) => sockA1.once("messagesRead", resolve));
        const readAck = await new Promise((resolve) =>
            sockB.emit("markAsRead", { senderId: userAId }, resolve)
        );
        assert.strictEqual(readAck.success, true);
        const readEvt = await readPromise;
        assert.ok(readEvt.messageIds.includes(msgId1));

        // 18 & 19. Offline recipient -> sent -> connects -> delivered
        const offlineAck = await new Promise((resolve) =>
            sockA1.emit(
                "sendMessage",
                { receiverId: userCId, text: "Hey Carol while offline", clientMessageId: "cmsg-2" },
                resolve
            )
        );
        assert.strictEqual(offlineAck.success, true);
        assert.strictEqual(offlineAck.message.status, "sent");

        const deliveredPromise = new Promise((resolve) => sockA1.once("messagesDelivered", resolve));
        sockC = await connectSocket(baseUrl, tokenC);
        const deliveredEvt = await deliveredPromise;
        assert.strictEqual(deliveredEvt.receiverId, userCId);
        assert.ok(deliveredEvt.messageIds.includes(offlineAck.message._id));

        // 12. Fetch previous messages & conversation isolation
        const histC = await request(baseUrl, "GET", `/api/messages/${userAId}`, null, tokenC);
        assert.strictEqual(histC.status, 200);
        assert.strictEqual(histC.body.messages.length, 1);
        assert.strictEqual(histC.body.messages[0].text, "Hey Carol while offline");

        // 16 & 17. Authorized vs unauthorized delete
        const unauthDel = await request(baseUrl, "DELETE", `/api/messages/${msgId1}`, null, tokenB);
        assert.strictEqual(unauthDel.status, 403);

        const delBroadcast = new Promise((resolve) => sockB.once("messageDeleted", resolve));
        const delAck = await new Promise((resolve) =>
            sockA1.emit("deleteMessage", { messageId: msgId1 }, resolve)
        );
        assert.strictEqual(delAck.success, true);
        const delEvt = await delBroadcast;
        assert.strictEqual(delEvt.messageId, msgId1);
        assert.strictEqual(await Message.findById(msgId1), null);

        // 13. Multi-session disconnect keeps online until last socket closes
        sockA1.disconnect();
        await new Promise((r) => setTimeout(r, 150));
        assert.strictEqual(isUserOnline(userAId), true);

        const offlinePromise = new Promise((resolve) => sockB.once("userOffline", resolve));
        sockA2.disconnect();
        const offlineEvt = await offlinePromise;
        assert.strictEqual(offlineEvt.userId, userAId);
        assert.strictEqual(offlineEvt.isOnline, false);
        assert.ok(offlineEvt.lastSeen);

        console.log("ALL 19 BACKEND & SOCKET.IO SCENARIOS PASSED!");
    } finally {
        if (sockA1) sockA1.disconnect();
        if (sockA2) sockA2.disconnect();
        if (sockB) sockB.disconnect();
        if (sockC) sockC.disconnect();
        await new Promise((r) => setTimeout(r, 100));
        server.close();
        await mongoose.disconnect();
        await mongoServer.stop();
    }
}

runTests().catch((err) => {
    console.error("TEST SUITE FAILED:", err);
    process.exit(1);
});
