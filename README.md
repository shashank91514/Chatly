# Chatly — Real-Time One-to-One Chat Application

Chatly is a full-stack MERN + Socket.IO real-time one-to-one text messaging application built with a clean modular backend architecture and a balanced charcoal, warm off-white, cream, soft beige, and champagne-gold user interface.

---

## Core Features

- **Secure Authentication:** User registration and login with `bcryptjs` password hashing and JWT token verification.
- **User Discovery & Profiles:** Browse registered users, search by name or email, view profiles, and update display name, email, bio, or password.
- **Real-Time One-to-One Messaging:** Instant message delivery over authenticated Socket.IO connections with MongoDB persistence.
- **Presence & Last Seen:** Real-time online/offline status across multiple browser sessions plus accurate last-seen timestamps.
- **Typing Indicators:** Live typing / stop-typing notifications scoped to the active one-to-one conversation.
- **Delivery & Read Receipts:** Reliable `sent`, `delivered`, and `read` transitions, including automatic delivery sync when offline recipients reconnect.
- **Message Deletion:** Authorized message deletion (`sender`-only) synchronized in real time across participants.
- **Duplicate Prevention & Reconnection Safety:** `clientMessageId` deduplication and automatic state re-sync on socket reconnect.
- **Responsive UI:** Three-column desktop layout (Charcoal sidebar, Warm off-white chat list, Cream/ivory chat window) with dedicated mobile list/chat navigation views.

> **Scope:** Strictly focused on private one-to-one text communication (no group chats, media/file uploads, voice notes, or video calls).

---

## Tech Stack

- **Backend:** Node.js, Express 5, MongoDB, Mongoose, Socket.IO, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Socket.IO Client, Lucide React

---

## Project Structure

```text
Chatly/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── messageController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Message.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── messageRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   ├── authServices.js
│   │   ├── messageServices.js
│   │   └── userServices.js
│   ├── sockets/
│   │   ├── socket.js
│   │   ├── socketHandlers.js
│   │   └── socketState.js
│   ├── tests/
│   │   └── apiAndSocket.test.js
│   ├── utils/
│   │   └── AppError.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── services/
    │   ├── utils/
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your real values:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/chatly?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## Installation & Running Locally

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

The backend runs on `http://localhost:5000` (health check at `GET /api/health`).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173`.

### 3. Automated Backend & Socket.IO Tests

```bash
cd backend
npm test
```

Runs an isolated in-memory MongoDB + Socket.IO integration suite covering registration, duplicate checks, login, JWT middleware, user search/profile updates, socket auth, multi-session presence, real-time messaging, offline delivery sync, read receipts, typing indicators, duplicate prevention, and authorized message deletion.

---

## API & Socket.IO Reference

### REST Endpoints

- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/users/me` — Get current authenticated user profile
- `PUT /api/users/me` — Update current user name, email, or bio
- `PUT /api/users/me/password` — Change current user password
- `GET /api/users` — List other registered users with last message & unread counts
- `GET /api/users/search?q=` — Search users by name or email
- `GET /api/users/:id` — Get a user's public profile
- `GET /api/messages/:userId` — Fetch conversation history & mark incoming messages read
- `POST /api/messages` — Send a message over HTTP
- `PATCH /api/messages/:userId/read` — Mark conversation messages as read
- `DELETE /api/messages/:messageId` — Delete your own message

### Socket.IO Events

- **Client → Server:** `sendMessage`, `typing`, `stopTyping`, `markAsRead`, `deleteMessage`, `getOnlineUsers`
- **Server → Client:** `onlineUsers`, `userOnline`, `userOffline`, `receiveMessage`, `messagesDelivered`, `messagesRead`, `userTyping`, `userStoppedTyping`, `messageDeleted`, `socketError`

---

## Deployment Guide

### 1. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster and database user with read/write permissions.
2. Under **Network Access**, allow your backend host's outbound IPs (or `0.0.0.0/0` if required by dynamic PaaS hosts).
3. Copy the SRV connection string into `MONGO_URI`.

### 2. Deploy Backend (Render / Railway)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:** Set `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, and `CLIENT_URL` to your deployed frontend origin (comma-separated if multiple origins, e.g. `https://chatly.vercel.app`).

### 3. Deploy Frontend (Vercel / Netlify)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL=https://your-backend-domain.com/api`
  - `VITE_SOCKET_URL=https://your-backend-domain.com`
- For SPA routing on Vercel/Netlify, configure a rewrite so all paths serve `/index.html`.

---

## Screenshots

_Add screenshots of your deployed Chatly application below:_

- Login & Registration (`docs/screenshots/auth.png`)
- Three-Column Chat Dashboard (`docs/screenshots/dashboard.png`)
- Mobile Responsive Chat View (`docs/screenshots/mobile.png`)
