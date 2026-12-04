const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");
const AuditLog = require("./audit.model");

async function recordAudit({ actor, action, entityType, entityId, summary }) {
  const entry = {
    actorId: actor?._id || actor?.id || null,
    actorName: actor?.name || "System",
    actorEmail: actor?.email || "",
    actorRole: actor?.role || "",
    action,
    entityType,
    entityId: entityId ? String(entityId) : null,
    summary,
  };

  try {
    if (!isDbConnected()) {
      return memoryStore.appendAuditLog(entry);
    }
    return await AuditLog.create(entry);
  } catch (err) {
    console.warn("Audit log write skipped:", err.message);
    return null;
  }
}

async function listAuditLogs({ entityType, limit = 50 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  if (!isDbConnected()) {
    return memoryStore.listAuditLogs({ entityType, limit: safeLimit });
  }
  const filter = entityType ? { entityType } : {};
  return AuditLog.find(filter).sort({ createdAt: -1 }).limit(safeLimit);
}

module.exports = {
  recordAudit,
  listAuditLogs,
};
