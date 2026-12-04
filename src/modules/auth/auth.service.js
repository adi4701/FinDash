const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ApiError = require("../../common/utils/apiError");
const User = require("../users/user.model");
const env = require("../../config/env");
const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");

function signToken(user) {
  return jwt.sign(
    {
      role: user.role,
      status: user.status,
    },
    env.JWT_SECRET,
    {
      algorithm: "HS256",
      subject: String(user._id),
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );
}

function formatAuthResponse(user, token) {
  return {
    token,
    user: {
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  };
}

function getBootstrapStatus() {
  if (isDbConnected()) {
    return { needsSetup: false, defaultEmail: "admin@findash.local" };
  }
  return {
    needsSetup: memoryStore.needsAdminSetup(),
    defaultEmail: "admin@findash.local",
  };
}

async function bootstrapAdmin(payload) {
  if (isDbConnected() || !memoryStore.needsAdminSetup()) {
    throw new ApiError(409, "Admin account has already been configured");
  }

  const admin = await memoryStore.claimAdminAccount(payload);
  if (!admin) {
    throw new ApiError(409, "Admin account has already been configured");
  }

  const token = signToken(admin);
  return formatAuthResponse(admin, token);
}

async function login(email, password) {
  const user = isDbConnected()
    ? await User.findOne({ email: email.toLowerCase() }).select("+passwordHash")
    : memoryStore.findUserByEmail(email);

  if (!user || !user.passwordHash) {
    throw new ApiError(401, "Invalid credentials");
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Inactive users cannot login");
  }

  const token = signToken(user);
  return formatAuthResponse(user, token);
}

module.exports = {
  login,
  getBootstrapStatus,
  bootstrapAdmin,
};
