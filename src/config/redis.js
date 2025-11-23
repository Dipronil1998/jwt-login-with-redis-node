// src/config/redis.js
const Redis = require("ioredis");

const redis = new Redis(process.env.REDIS_URL);

// just logs for debugging
redis.on("connect", () => {
  console.log("Redis connected");
});
redis.on("error", (err) => {
  console.error("Redis error", err);
});

module.exports = redis;
