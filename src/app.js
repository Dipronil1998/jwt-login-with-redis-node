// src/app.js
require("dotenv").config();
const express = require("express");
const app = express();

const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/auth");

app.use(express.json());

// Public route
app.use("/auth", authRoutes);

// Example protected route
app.get("/profile", authMiddleware, (req, res) => {
  // req.user from token
  res.json({
    message: "Protected route",
    user: req.user,
  });
});

module.exports = app;
