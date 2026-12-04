const ApiError = require("../../common/utils/apiError");
const { isDbConnected } = require("../../config/db");
const memoryStore = require("../../config/memoryStore");
const FinancialRecord = require("../records/record.model");
const budgetsService = require("../budgets/budgets.service");
const AuditLog = require("./audit.model");
const AuditFlag = require("./auditFlag.model");
const { recordAudit } = require("./audit.service");
const { GEMINI_MODEL, getGenAiClient, handleGeminiError } = require("../ai/ai.service");
const {
  ALLOWED_PATTERN_TYPES,
  normalizeGeminiFindings,
  reconcileAuditFlags,
  sortAuditFlags,
  summarizeAuditFlags,
} = require("./auditAnalysis.utils");

let scanInFlight = false;
let pendingAutoActor = null;
let debounceTimer = null;

async function loadAuditContext() {
  const [records, recentLogs, budgets] = await Promise.all([
    isDbConnected()
      ? FinancialRecord.find({}).sort({ date: -1 }).limit(150).lean()
      : Promise.resolve(
          [...memoryStore.getAllRecords()]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 150)
        ),
    isDbConnected()
      ? AuditLog.find({}).sort({ createdAt: -1 }).limit(50).lean()
      : Promise.resolve(memoryStore.listAuditLogs({ limit: 50 })),
    budgetsService.listBudgetsWithSpend(),
  ]);

  return { records, recentLogs, budgets };
}

async function loadPersistedFlags() {
  if (!isDbConnected()) {
    return sortAuditFlags(memoryStore.listAuditFlags());
  }
  const docs = await AuditFlag.find({}).lean();
  return sortAuditFlags(docs);
}

async function persistReconciledFlags(nextFlags) {
  if (!isDbConnected()) {
    return memoryStore.replaceAuditFlags(nextFlags);
  }

  await AuditFlag.deleteMany({});
  if (nextFlags.length === 0) return [];

  const toInsert = nextFlags.map((flag) => {
    const { _id, ...rest } = flag;
    return rest;
  });
  const created = await AuditFlag.insertMany(toInsert);
  return sortAuditFlags(created.map((doc) => doc.toObject()));
}

async function enrichFlagsWithRecords(flags) {
  if (!flags.length) return [];

  const records = isDbConnected()
    ? await FinancialRecord.find({
        _id: { $in: flags.map((f) => f.recordId).filter(Boolean) },
      }).lean()
    : memoryStore.getAllRecords();

  const byId = new Map(records.map((r) => [String(r._id), r]));

  return flags.map((flag) => {
    const rec = flag.recordId ? byId.get(String(flag.recordId)) : null;
    return {
      ...flag,
      record: rec
        ? {
            _id: String(rec._id),
            category: rec.category,
            type: rec.type,
            amount: rec.amount,
            date: rec.date,
            notes: rec.notes || "",
          }
        : null,
    };
  });
}

async function listAuditAnomalies() {
  const rawFlags = await loadPersistedFlags();
  const flags = await enrichFlagsWithRecords(rawFlags);
  return {
    flags,
    summary: summarizeAuditFlags(flags),
    lastScan: memoryStore.getAuditScanState(),
  };
}

async function runTransactionAuditScan({ actor = null, triggerSource = "manual" } = {}) {
  const startedAt = new Date().toISOString();
  scanInFlight = true;
  memoryStore.setAuditScanState({
    status: "running",
    triggerSource,
    startedAt,
    error: null,
  });

  try {
    const { ai, Type } = await getGenAiClient();
    const { records, recentLogs, budgets } = await loadAuditContext();

    if (records.length === 0) {
      const existing = await loadPersistedFlags();
      const kept = existing.filter((f) => f.status !== "open");
      await persistReconciledFlags(kept);
      const completedAt = new Date().toISOString();
      memoryStore.setAuditScanState({
        status: "completed",
        triggerSource,
        startedAt,
        completedAt,
        analyzedRecordCount: 0,
        flaggedCount: 0,
        error: null,
        model: GEMINI_MODEL,
      });
      return listAuditAnomalies();
    }

    const validRecordIds = new Set(records.map((r) => String(r._id)));
    const compactRecords = records.map((r) => ({
      recordId: String(r._id),
      date: r.date ? new Date(r.date).toISOString().slice(0, 10) : null,
      type: r.type,
      category: r.category,
      amount: Number(r.amount || 0),
      notes: String(r.notes || "").slice(0, 140),
    }));

    const compactLogs = recentLogs.slice(0, 30).map((log) => ({
      action: log.action,
      actorName: log.actorName,
      actorRole: log.actorRole,
      entityId: log.entityId,
      summary: log.summary,
      timestamp: log.createdAt ? new Date(log.createdAt).toISOString() : null,
    }));

    const compactBudgets = budgets.map((b) => ({
      category: b.category,
      monthlyLimit: b.monthlyLimit,
      spent: b.spent,
      utilization: b.utilization,
      status: b.status,
    }));

    const systemInstruction = [
      "You are an automated forensic financial auditor inspecting an organization's transaction ledger and audit logs.",
      "Detect genuine outliers or potentially fraudulent patterns such as: statistical amount outliers, duplicate or near-duplicate charges, split structuring right below budget caps, sudden velocity spikes, suspicious/vague expense memos on large outflows, or unexplained rapid edit/delete activity.",
      "Ground EVERY finding strictly in the provided JSON data. Cite exact amounts, categories, and dates.",
      "Only set recordId to an exact recordId string from the provided transactions array (or empty string if it is a cross-record pattern).",
      `Use patternType strictly from: ${ALLOWED_PATTERN_TYPES.join(", ")}.`,
      "Assign severity ('high', 'medium', 'low') and riskScore (integer 1-100). Be selective and avoid false positives on routine balanced entries; return up to 6 highest-signal discrepancies.",
    ].join(" ");

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Audit these transactions, monthly budgets, and recent activity logs for outliers or fraudulent patterns:\n${JSON.stringify({
        transactions: compactRecords,
        budgets: compactBudgets,
        recentAuditLogs: compactLogs,
      })}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            findings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  recordId: {
                    type: Type.STRING,
                    description: "Exact recordId from transactions array, or empty string for cross-record pattern.",
                  },
                  patternType: {
                    type: Type.STRING,
                    description:
                      "One of: outlier_amount, duplicate_suspect, split_structuring, velocity_spike, unusual_category, policy_discrepancy.",
                  },
                  severity: {
                    type: Type.STRING,
                    description: "high, medium, or low",
                  },
                  riskScore: {
                    type: Type.INTEGER,
                    description: "Risk score from 1 to 100",
                  },
                  title: {
                    type: Type.STRING,
                    description: "Concise forensic discrepancy title (max 80 chars).",
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "Data-grounded explanation citing exact amounts, categories, or timestamps.",
                  },
                  recommendedAction: {
                    type: Type.STRING,
                    description: "Concrete next compliance verification step.",
                  },
                },
                required: [
                  "recordId",
                  "patternType",
                  "severity",
                  "riskScore",
                  "title",
                  "explanation",
                  "recommendedAction",
                ],
              },
            },
          },
          required: ["findings"],
        },
      },
    });

    const parsed = JSON.parse((response.text || "{}").trim());
    const normalized = normalizeGeminiFindings(parsed.findings, validRecordIds);
    const existing = await loadPersistedFlags();
    const reconciled = reconcileAuditFlags(existing, normalized, {
      triggerSource,
      model: GEMINI_MODEL,
      generateId: memoryStore.generateObjectId,
    });

    const saved = await persistReconciledFlags(reconciled);
    const openCount = saved.filter((f) => f.status === "open").length;
    const completedAt = new Date().toISOString();

    memoryStore.setAuditScanState({
      status: "completed",
      triggerSource,
      startedAt,
      completedAt,
      analyzedRecordCount: records.length,
      flaggedCount: openCount,
      error: null,
      model: GEMINI_MODEL,
    });

    await recordAudit({
      actor: actor || { name: "Automated Auditor", email: "", role: "system" },
      action: triggerSource === "auto" ? "ai.auto_audit_completed" : "ai.audit_scan_completed",
      entityType: "ai",
      entityId: null,
      summary: `Analyzed ${records.length} transactions via Gemini (${triggerSource}) — ${openCount} open discrepanc${openCount === 1 ? "y" : "ies"} flagged`,
    });

    return listAuditAnomalies();
  } catch (error) {
    let normalizedErr;
    try {
      handleGeminiError(error);
    } catch (handled) {
      normalizedErr = handled;
    }

    memoryStore.setAuditScanState({
      status: "failed",
      triggerSource,
      startedAt,
      completedAt: new Date().toISOString(),
      error: normalizedErr.message,
      model: GEMINI_MODEL,
    });

    throw normalizedErr;
  } finally {
    scanInFlight = false;
    if (pendingAutoActor) {
      const nextActor = pendingAutoActor;
      pendingAutoActor = null;
      scheduleAutomatedTransactionAudit(nextActor);
    }
  }
}

function scheduleAutomatedTransactionAudit(actor, { delayMs = 600 } = {}) {
  if (process.env.NODE_ENV === "test") {
    return false;
  }

  if (scanInFlight) {
    pendingAutoActor = actor || { name: "Automated Auditor", role: "system" };
    return true;
  }

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    runTransactionAuditScan({ actor, triggerSource: "auto" }).catch((err) => {
      console.warn("Automated Gemini audit scan did not complete:", err.message);
    });
  }, delayMs);

  if (typeof debounceTimer.unref === "function") {
    debounceTimer.unref();
  }

  return true;
}

async function updateAuditFlagStatus(id, status, actor) {
  let updated;
  if (!isDbConnected()) {
    updated = memoryStore.updateAuditFlagStatus(id, status, actor);
  } else {
    updated = await AuditFlag.findByIdAndUpdate(
      id,
      {
        status,
        resolvedBy: status === "open" ? null : actor?.name || actor?.email || "Reviewer",
        resolvedAt: status === "open" ? null : new Date(),
      },
      { new: true }
    ).lean();
  }

  if (!updated) {
    throw new ApiError(404, "Audit discrepancy flag not found");
  }

  await recordAudit({
    actor,
    action: "audit.flag_triaged",
    entityType: "ai",
    entityId: String(updated._id),
    summary: `Marked discrepancy "${updated.title}" as ${status}`,
  });

  const [enriched] = await enrichFlagsWithRecords([updated]);
  return enriched;
}

module.exports = {
  listAuditAnomalies,
  runTransactionAuditScan,
  scheduleAutomatedTransactionAudit,
  updateAuditFlagStatus,
};
