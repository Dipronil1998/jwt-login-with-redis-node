// src/services/userService.js
const bcrypt = require("bcryptjs");

// Just a fake user for demo
const fakeUser = {
  id: 1,
  email: "test@example.com",
  passwordHash: bcrypt.hashSync("password123", 10),
  name: "Test User",
};

async function findUserByEmail(email) {
  if (email === fakeUser.email) return fakeUser;
  return null;
}

async function validateUserPassword(user, password) {
  return bcrypt.compare(password, user.passwordHash);
}

module.exports = {
  findUserByEmail,
  validateUserPassword,
};
