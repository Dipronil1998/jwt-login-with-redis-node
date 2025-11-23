// src/services/tokenService.js
const jwt = require("jsonwebtoken");
const redis = require("../config/redis");
const { v4: uuidv4 } = require("uuid");

const ACCESS_TOKEN_TTL = process.env.JWT_ACCESS_EXPIRES_IN;
const REFRESH_TOKEN_TTL = process.env.JWT_REFRESH_EXPIRES_IN;

function generateAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL,
  });
}

function generateRefreshToken(payload) {
  // You can embed jti to help with rotation / blacklisting
  const jti = uuidv4();

  return jwt.sign({ ...payload, jti }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL,
  });
}

/**
 * Store refresh token in Redis
 * Key idea:
 *   key: `refreshToken:<userId>:<jti>`
 *   value: "1"
 *   set expiry to refresh token lifetime (in seconds)
 */
async function storeRefreshToken(userId, jti, expiresInSeconds) {
  const key = `refreshToken:${userId}:${jti}`;
  await redis.set(key, "1", "EX", expiresInSeconds);
  return key;
}

/**
 * Check if refresh token is still valid in Redis
 */
async function isRefreshTokenValid(userId, jti) {
  const key = `refreshToken:${userId}:${jti}`;
  const result = await redis.get(key);
  return result === "1";
}

/**
 * Delete a specific refresh token (logout from single device)
 */
async function revokeRefreshToken(userId, jti) {
  const key = `refreshToken:${userId}:${jti}`;
  await redis.del(key);
}

/**
 * Optionally: revoke all user refresh tokens (logout from all devices)
 */
async function revokeAllRefreshTokensForUser(userId) {
  const pattern = `refreshToken:${userId}:*`;
  const stream = redis.scanStream({ match: pattern });
  const keysToDelete = [];
  return new Promise((resolve, reject) => {
    stream.on("data", (keys) => {
      if (keys.length) {
        keysToDelete.push(...keys);
      }
    });
    stream.on("end", async () => {
      if (keysToDelete.length) {
        await redis.del(...keysToDelete);
      }
      resolve();
    });
    stream.on("error", reject);
  });
}

/**
 * Verify access token
 */
function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

/**
 * Verify refresh token
 */
function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

/**
 * Helper: get expiry (in seconds) from refresh token
 */
function getRefreshTokenExpiryInSeconds(decodedRefreshToken) {
  // decoded token has `exp` field in seconds since epoch
  const now = Math.floor(Date.now() / 1000);
  return decodedRefreshToken.exp - now;
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  storeRefreshToken,
  isRefreshTokenValid,
  revokeRefreshToken,
  revokeAllRefreshTokensForUser,
  getRefreshTokenExpiryInSeconds,
};
