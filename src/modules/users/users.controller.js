const asyncHandler = require("../../common/utils/asyncHandler");
const usersService = require("./users.service");
const { recordAudit } = require("../audit/audit.service");

const createUser = asyncHandler(async (req, res) => {
  const user = await usersService.createUser(req.body);
  await recordAudit({
    actor: req.user,
    action: "user.created",
    entityType: "user",
    entityId: user._id,
    summary: `Added ${user.name} (${user.email}) with role ${user.role}`,
  });
  res.status(201).json({ success: true, data: user });
});

const listUsers = asyncHandler(async (_req, res) => {
  const users = await usersService.listUsers();
  res.status(200).json({ success: true, data: users });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await usersService.getUserById(req.params.id);
  res.status(200).json({ success: true, data: user });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await usersService.updateUser(req.params.id, req.body, req.user._id);
  const changes = [];
  if (req.body.role) changes.push(`role → ${user.role}`);
  if (typeof req.body.isActive === "boolean") {
    changes.push(user.isActive ? "activated" : "deactivated");
  }
  await recordAudit({
    actor: req.user,
    action: "user.updated",
    entityType: "user",
    entityId: user._id,
    summary: `Updated ${user.name} (${changes.join(", ") || "profile"})`,
  });
  res.status(200).json({ success: true, data: user });
});

module.exports = {
  createUser,
  listUsers,
  getUser,
  updateUser,
};
