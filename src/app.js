// src/app.js
require("dotenv").config();
const express = require("express");
var cors = require('cors')
const app = express();
app.use(cors())


const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/auth");

app.use(express.json());

// Public route
app.get('/',(req, res)=>{
  res.json({message: 'jwt-login-with-redis-node'})
})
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
