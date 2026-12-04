const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const env = require("./env");

function generateObjectId() {
  return crypto.randomBytes(12).toString("hex");
}

function createInitialState() {
  const now = new Date();
  const adminId = generateObjectId();
  const analystId = generateObjectId();
  const viewerId = generateObjectId();

  const configuredPasscode = env.ADMIN_PASSCODE ? env.ADMIN_PASSCODE.trim() : "";
  const initialAdminHash = configuredPasscode
    ? bcrypt.hashSync(configuredPasscode, env.BCRYPT_SALT_ROUNDS)
    : null;

  const users = [
    {
      _id: adminId,
      name: "Admin User",
      email: "admin@findash.local",
      passwordHash: initialAdminHash,
      role: "admin",
      status: "active",
      createdAt: new Date(now.getTime() - 86400000 * 10),
      updatedAt: new Date(now.getTime() - 86400000 * 10),
    },
    {
      _id: analystId,
      name: "Analyst User",
      email: "analyst@findash.local",
      passwordHash: null,
      role: "analyst",
      status: "active",
      createdAt: new Date(now.getTime() - 86400000 * 5),
      updatedAt: new Date(now.getTime() - 86400000 * 5),
    },
    {
      _id: viewerId,
      name: "Viewer User",
      email: "viewer@findash.local",
      passwordHash: null,
      role: "viewer",
      status: "active",
      createdAt: new Date(now.getTime() - 86400000 * 2),
      updatedAt: new Date(now.getTime() - 86400000 * 2),
    },
  ];

  const records = [
    {
      _id: generateObjectId(),
      amount: 5000,
      type: "income",
      category: "Salary",
      date: new Date(now.getFullYear(), now.getMonth(), 1),
      notes: "Monthly salary",
      createdBy: adminId,
      createdAt: new Date(now.getFullYear(), now.getMonth(), 1),
      updatedAt: new Date(now.getFullYear(), now.getMonth(), 1),
    },
    {
      _id: generateObjectId(),
      amount: 1200,
      type: "expense",
      category: "Rent",
      date: new Date(now.getFullYear(), now.getMonth(), 2),
      notes: "House rent",
      createdBy: adminId,
      createdAt: new Date(now.getFullYear(), now.getMonth(), 2),
      updatedAt: new Date(now.getFullYear(), now.getMonth(), 2),
    },
    {
      _id: generateObjectId(),
      amount: 450,
      type: "expense",
      category: "Groceries",
      date: new Date(now.getFullYear(), now.getMonth(), 3),
      notes: "Supermarket shopping",
      createdBy: analystId,
      createdAt: new Date(now.getFullYear(), now.getMonth(), 3),
      updatedAt: new Date(now.getFullYear(), now.getMonth(), 3),
    },
    {
      _id: generateObjectId(),
      amount: 700,
      type: "income",
      category: "Freelance",
      date: new Date(now.getFullYear(), now.getMonth(), 10),
      notes: "Website project",
      createdBy: adminId,
      createdAt: new Date(now.getFullYear(), now.getMonth(), 10),
      updatedAt: new Date(now.getFullYear(), now.getMonth(), 10),
    },
  ];

  const budgets = [
    {
      _id: generateObjectId(),
      category: "Rent",
      monthlyLimit: 1500,
      createdBy: adminId,
      createdAt: new Date(now.getTime() - 86400000 * 7),
      updatedAt: new Date(now.getTime() - 86400000 * 7),
    },
    {
      _id: generateObjectId(),
      category: "Groceries",
      monthlyLimit: 500,
      createdBy: adminId,
      createdAt: new Date(now.getTime() - 86400000 * 6),
      updatedAt: new Date(now.getTime() - 86400000 * 6),
    },
    {
      _id: generateObjectId(),
      category: "Cloud Hosting",
      monthlyLimit: 400,
      createdBy: adminId,
      createdAt: new Date(now.getTime() - 86400000 * 4),
      updatedAt: new Date(now.getTime() - 86400000 * 4),
    },
  ];

  const auditLogs = [
    {
      _id: generateObjectId(),
      actorId: adminId,
      actorName: "Admin User",
      actorEmail: "admin@findash.local",
      actorRole: "admin",
      action: "record.created",
      entityType: "record",
      entityId: records[3]._id,
      summary: "Logged income of $700.00 in Freelance",
      createdAt: new Date(now.getTime() - 86400000 * 1),
    },
    {
      _id: generateObjectId(),
      actorId: analystId,
      actorName: "Analyst User",
      actorEmail: "analyst@findash.local",
      actorRole: "analyst",
      action: "record.created",
      entityType: "record",
      entityId: records[2]._id,
      summary: "Logged expense of $450.00 in Groceries",
      createdAt: new Date(now.getTime() - 86400000 * 3),
    },
    {
      _id: generateObjectId(),
      actorId: adminId,
      actorName: "Admin User",
      actorEmail: "admin@findash.local",
      actorRole: "admin",
      action: "budget.created",
      entityType: "budget",
      entityId: budgets[0]._id,
      summary: "Set monthly budget for Rent to $1,500.00",
      createdAt: new Date(now.getTime() - 86400000 * 7),
    },
  ];

  return {
    users,
    records,
    budgets,
    auditLogs,
    auditFlags: [],
    auditScanState: {
      status: "idle",
      triggerSource: null,
      startedAt: null,
      completedAt: null,
      analyzedRecordCount: 0,
      flaggedCount: 0,
      error: null,
      model: "gemini-4-hydrogen",
    },
    adminClaimed: Boolean(configuredPasscode),
  };
}

let state = createInitialState();

function resetStore() {
  state = createInitialState();
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function populateRecord(record) {
  const creator = state.users.find((u) => u._id === record.createdBy);
  return {
    ...record,
    createdBy: creator
      ? { _id: creator._id, name: creator.name, email: creator.email, role: creator.role }
      : record.createdBy,
  };
}

function needsAdminSetup() {
  if (env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim()) {
    return false;
  }
  return !state.adminClaimed;
}

function findUserByEmail(email) {
  const normalized = email.toLowerCase();
  return state.users.find((u) => u.email === normalized) || null;
}

function findUserById(id) {
  return state.users.find((u) => u._id === String(id)) || null;
}

async function claimAdminAccount({ email, password, name }) {
  if (!needsAdminSetup()) {
    return null;
  }
  const admin = state.users.find((u) => u.role === "admin");
  if (!admin) {
    return null;
  }
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  if (email) {
    admin.email = email.toLowerCase().trim();
  }
  if (name) {
    admin.name = name.trim();
  }
  admin.passwordHash = passwordHash;
  admin.updatedAt = new Date();
  state.adminClaimed = true;
  return admin;
}

function listUsers() {
  return [...state.users]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(sanitizeUser);
}

function createUser({ name, email, passwordHash, role, status }) {
  const now = new Date();
  const user = {
    _id: generateObjectId(),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash,
    role: role || "viewer",
    status: status || "active",
    createdAt: now,
    updatedAt: now,
  };
  state.users.push(user);
  return sanitizeUser(user);
}

function updateUser(id, payload) {
  const user = findUserById(id);
  if (!user) return null;
  if (payload.name !== undefined) user.name = payload.name.trim();
  if (payload.role !== undefined) user.role = payload.role;
  if (payload.status !== undefined) user.status = payload.status;
  user.updatedAt = new Date();
  return sanitizeUser(user);
}

function filterRecords(query = {}) {
  return state.records.filter((r) => {
    if (query.type && r.type !== query.type) return false;
    if (query.category && !r.category.toLowerCase().includes(String(query.category).toLowerCase())) {
      return false;
    }
    const recDate = new Date(r.date).getTime();
    if (query.startDate && recDate < new Date(query.startDate).getTime()) return false;
    if (query.endDate && recDate > new Date(query.endDate).getTime()) return false;
    return true;
  });
}

function getAllRecords(query = {}) {
  return filterRecords(query)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map(populateRecord);
}

function listRecords(query) {
  const filtered = filterRecords(query);
  const sortField = query.sortBy || "date";
  const sortDir = query.sortOrder === "asc" ? 1 : -1;

  filtered.sort((a, b) => {
    const av = sortField === "amount" ? a.amount : new Date(a[sortField]).getTime();
    const bv = sortField === "amount" ? b.amount : new Date(b[sortField]).getTime();
    return (av - bv) * sortDir;
  });

  const page = query.page || 1;
  const limit = query.limit || 10;
  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit).map(populateRecord);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

function createRecord(payload, userId) {
  const now = new Date();
  const record = {
    _id: generateObjectId(),
    amount: Number(payload.amount),
    type: payload.type,
    category: payload.category.trim(),
    date: new Date(payload.date),
    notes: (payload.notes || "").trim(),
    createdBy: String(userId),
    createdAt: now,
    updatedAt: now,
  };
  state.records.push(record);
  return populateRecord(record);
}

function getRecordById(id) {
  const record = state.records.find((r) => r._id === String(id));
  return record ? populateRecord(record) : null;
}

function updateRecord(id, payload) {
  const record = state.records.find((r) => r._id === String(id));
  if (!record) return null;
  if (payload.amount !== undefined) record.amount = Number(payload.amount);
  if (payload.type !== undefined) record.type = payload.type;
  if (payload.category !== undefined) record.category = payload.category.trim();
  if (payload.date !== undefined) record.date = new Date(payload.date);
  if (payload.notes !== undefined) record.notes = payload.notes.trim();
  record.updatedAt = new Date();
  return populateRecord(record);
}

function deleteRecord(id) {
  const idx = state.records.findIndex((r) => r._id === String(id));
  if (idx === -1) return null;
  const [removed] = state.records.splice(idx, 1);
  return { id: String(id), record: removed };
}

function getSummary(query) {
  const records = filterRecords(query);
  let totalIncome = 0;
  let totalExpenses = 0;
  for (const r of records) {
    if (r.type === "income") totalIncome += r.amount;
    if (r.type === "expense") totalExpenses += r.amount;
  }
  return {
    totalIncome: Math.round(totalIncome * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    netBalance: Math.round((totalIncome - totalExpenses) * 100) / 100,
  };
}

function getCategoryTotals(query) {
  const records = filterRecords(query);
  const map = new Map();
  for (const r of records) {
    const key = `${r.type}::${r.category}`;
    const existing = map.get(key) || { _id: { type: r.type, category: r.category }, total: 0 };
    existing.total = Math.round((existing.total + r.amount) * 100) / 100;
    map.set(key, existing);
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a._id.type !== b._id.type) return a._id.type.localeCompare(b._id.type);
    return b.total - a.total;
  });
}

function getRecentActivity() {
  return [...state.records]
    .sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10);
}

function getMonthlyTrends(query) {
  const records = filterRecords(query);
  const map = new Map();
  for (const r of records) {
    const d = new Date(r.date);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const key = `${year}-${month}-${r.type}`;
    const existing = map.get(key) || { _id: { year, month, type: r.type }, total: 0 };
    existing.total = Math.round((existing.total + r.amount) * 100) / 100;
    map.set(key, existing);
  }
  return Array.from(map.values()).sort(
    (a, b) => a._id.year - b._id.year || a._id.month - b._id.month
  );
}

function listBudgets() {
  return [...state.budgets].sort((a, b) => a.category.localeCompare(b.category));
}

function upsertBudget({ category, monthlyLimit, createdBy }) {
  const trimmed = category.trim();
  const existing = state.budgets.find((b) => b.category.toLowerCase() === trimmed.toLowerCase());
  const now = new Date();
  if (existing) {
    existing.category = trimmed;
    existing.monthlyLimit = Number(monthlyLimit);
    existing.updatedAt = now;
    return existing;
  }
  const budget = {
    _id: generateObjectId(),
    category: trimmed,
    monthlyLimit: Number(monthlyLimit),
    createdBy: String(createdBy),
    createdAt: now,
    updatedAt: now,
  };
  state.budgets.push(budget);
  return budget;
}

function deleteBudget(id) {
  const idx = state.budgets.findIndex((b) => b._id === String(id));
  if (idx === -1) return null;
  const [removed] = state.budgets.splice(idx, 1);
  return removed;
}

function appendAuditLog(entry) {
  const item = {
    _id: generateObjectId(),
    actorId: entry.actorId ? String(entry.actorId) : null,
    actorName: entry.actorName || "System",
    actorEmail: entry.actorEmail || "",
    actorRole: entry.actorRole || "",
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ? String(entry.entityId) : null,
    summary: entry.summary,
    createdAt: new Date(),
  };
  state.auditLogs.unshift(item);
  if (state.auditLogs.length > 500) {
    state.auditLogs.length = 500;
  }
  return item;
}

function listAuditLogs({ entityType, limit = 50 } = {}) {
  const filtered = entityType
    ? state.auditLogs.filter((item) => item.entityType === entityType)
    : state.auditLogs;
  return [...filtered]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

function listAuditFlags() {
  return [...state.auditFlags];
}

function replaceAuditFlags(nextFlags) {
  state.auditFlags = Array.isArray(nextFlags) ? [...nextFlags] : [];
  return [...state.auditFlags];
}

function updateAuditFlagStatus(id, status, actor) {
  const flag = state.auditFlags.find((item) => item._id === String(id));
  if (!flag) return null;
  flag.status = status;
  flag.resolvedBy = status === "open" ? null : actor?.name || actor?.email || "Reviewer";
  flag.resolvedAt = status === "open" ? null : new Date();
  flag.updatedAt = new Date();
  return { ...flag };
}

function getAuditScanState() {
  return { ...state.auditScanState };
}

function setAuditScanState(patch) {
  state.auditScanState = {
    ...state.auditScanState,
    ...patch,
  };
  return { ...state.auditScanState };
}

module.exports = {
  generateObjectId,
  resetStore,
  sanitizeUser,
  needsAdminSetup,
  findUserByEmail,
  findUserById,
  claimAdminAccount,
  listUsers,
  createUser,
  updateUser,
  getAllRecords,
  listRecords,
  createRecord,
  getRecordById,
  updateRecord,
  deleteRecord,
  getSummary,
  getCategoryTotals,
  getRecentActivity,
  getMonthlyTrends,
  listBudgets,
  upsertBudget,
  deleteBudget,
  appendAuditLog,
  listAuditLogs,
  listAuditFlags,
  replaceAuditFlags,
  updateAuditFlagStatus,
  getAuditScanState,
  setAuditScanState,
};
