// src/routes/auth.js
const express = require("express");
const router = express.Router();

const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  storeRefreshToken,
  isRefreshTokenValid,
  revokeRefreshToken,
  revokeAllRefreshTokensForUser,
  getRefreshTokenExpiryInSeconds,
} = require("../services/tokenService");

const {
  findUserByEmail,
  validateUserPassword,
} = require("../services/userService");

/////////////////////
// POST /auth/login
/////////////////////
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isValid = await validateUserPassword(user, password);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const payload = {
      userId: user.id,
      email: user.email,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Decode refresh token to get jti and exp
    const decodedRefresh = verifyRefreshToken(refreshToken);
    const { jti } = decodedRefresh;

    // Store refresh token in Redis
    const ttlSeconds = getRefreshTokenExpiryInSeconds(decodedRefresh);
    await storeRefreshToken(user.id, jti, ttlSeconds);

    return res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (err) {
    console.error("Login error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

/////////////////////////
// POST /auth/refresh
/////////////////////////
router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired refresh token" });
    }

    const { userId, email, jti } = decoded;

    // Check if refresh token exists in Redis
    const valid = await isRefreshTokenValid(userId, jti);
    if (!valid) {
      return res.status(401).json({ message: "Refresh token revoked" });
    }

    // OPTIONAL: Refresh Token Rotation
    // 1) Revoke old refresh token
    await revokeRefreshToken(userId, jti);

    // 2) Generate new access & refresh token pair
    const payload = { userId, email };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    // 3) Store new refresh token in Redis
    const decodedNewRefresh = verifyRefreshToken(newRefreshToken);
    const ttlSeconds = getRefreshTokenExpiryInSeconds(decodedNewRefresh);
    await storeRefreshToken(userId, decodedNewRefresh.jti, ttlSeconds);

    return res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) {
    console.error("Refresh token error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

/////////////////////////
// POST /auth/logout   (single session)
/////////////////////////
router.post("/logout", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired refresh token" });
    }

    const { userId, jti } = decoded;
    await revokeRefreshToken(userId, jti);

    return res.json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

/////////////////////////////
// POST /auth/logout-all   (all sessions)
/////////////////////////////
router.post("/logout-all", async (req, res) => {
  try {
    const { userId } = req.body; // You might want to get this from auth middleware instead

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    await revokeAllRefreshTokensForUser(userId);

    return res.json({ message: "Logged out from all devices" });
  } catch (err) {
    console.error("Logout-all error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;
