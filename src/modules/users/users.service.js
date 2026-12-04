const bcrypt = require("bcryptjs");
const ApiError = require("../../common/utils/apiError");
const env = require("../../config/env");
const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");
const User = require("./user.model");

async function createUser(payload) {
  if (!isDbConnected()) {
    const exists = memoryStore.findUserByEmail(payload.email);
    if (exists) {
      throw new ApiError(409, "User with this email already exists");
    }
    const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);
    return memoryStore.createUser({ ...payload, passwordHash });
  }

  const exists = await User.findOne({ email: payload.email.toLowerCase() });

  if (exists) {
    throw new ApiError(409, "User with this email already exists");
  }

  const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    passwordHash,
    role: payload.role,
    status: payload.status,
  });

  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

async function listUsers() {
  if (!isDbConnected()) {
    return memoryStore.listUsers();
  }
  return User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 });
}

async function getUserById(id) {
  if (!isDbConnected()) {
    const user = memoryStore.sanitizeUser(memoryStore.findUserById(id));
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    return user;
  }

  const user = await User.findById(id, { passwordHash: 0 });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
}

async function updateUser(id, payload, actorId) {
  if (!isDbConnected()) {
    const user = memoryStore.findUserById(id);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    if (String(user._id) === String(actorId) && payload.status === "inactive") {
      throw new ApiError(400, "You cannot deactivate your own account");
    }
    if (String(user._id) === String(actorId) && payload.role && payload.role !== "admin") {
      throw new ApiError(400, "You cannot demote your own admin role");
    }
    return memoryStore.updateUser(id, payload);
  }

  const user = await User.findById(id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (String(user._id) === String(actorId) && payload.status === "inactive") {
    throw new ApiError(400, "You cannot deactivate your own account");
  }

  if (String(user._id) === String(actorId) && payload.role && payload.role !== "admin") {
    throw new ApiError(400, "You cannot demote your own admin role");
  }

  Object.assign(user, payload);
  await user.save();

  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    updatedAt: user.updatedAt,
  };
}

module.exports = {
  createUser,
  listUsers,
  getUserById,
  updateUser,
};
