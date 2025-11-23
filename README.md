# JWT Auth with Access & Refresh Tokens using Redis (Node.js + Express)

A complete example of **JWT authentication** in **Node.js** with:

- Short-lived **Access Tokens**
- Long-lived **Refresh Tokens**
- **Redis** to store/validate refresh tokens (so you can revoke & rotate them)
- **Express** routes and middleware

This README contains **all the code** you need to get started.

---

## ✨ Features

- 🔐 Login with email & password
- 🔑 JWT **Access Token** (short expiry) for protected APIs
- ♻️ JWT **Refresh Token** (long expiry), stored in Redis
- 🔄 **Refresh token rotation** (old refresh token revoked when refreshed)
- 🚪 Logout from **single session** (revoke one refresh token)
- 🚪🚪 Logout from **all sessions/devices**
- 🛡️ Simple auth middleware for protecting routes

---

## 🧱 Tech Stack

- Node.js + Express
- jsonwebtoken
- ioredis (Redis client)
- bcryptjs
- dotenv
- uuid

---

## 📁 Folder Structure (recommended)

```bash
.
├── src
│   ├── app.js
│   ├── server.js
│   ├── config
│   │   └── redis.js
│   ├── middleware
│   │   └── auth.js
│   ├── routes
│   │   └── auth.js
│   └── services
│       ├── tokenService.js
│       └── userService.js
├── .env
├── package.json
└── README.md



.env variable
PORT=4000
JWT_ACCESS_SECRET=dipronil
JWT_REFRESH_SECRET=dipronil
JWT_ACCESS_EXPIRES_IN=15m     # 15 minutes
JWT_REFRESH_EXPIRES_IN=7d     # 7 days
REDIS_URL=redis://localhost:6379
