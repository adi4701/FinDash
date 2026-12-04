const ALLOWED_PATTERN_TYPES = [
  "outlier_amount",
  "duplicate_suspect",
  "split_structuring",
  "velocity_spike",
  "unusual_category",
  "policy_discrepancy",
];

const ALLOWED_SEVERITIES = ["high", "medium", "low"];
const ALLOWED_FLAG_STATUSES = ["open", "acknowledged", "dismissed"];

const SEVERITY_RANK = { high: 0, medium: 1, low: 2 };
const STATUS_RANK = { open: 0, acknowledged: 1, dismissed: 2 };

function clampRiskScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 50;
  return Math.max(1, Math.min(100, Math.round(num)));
}

function normalizeGeminiFindings(rawFindings, validRecordIds = new Set()) {
  if (!Array.isArray(rawFindings)) return [];

  const validIds =
    validRecordIds instanceof Set ? validRecordIds : new Set(Array.from(validRecordIds || []).map(String));

  const seenFingerprints = new Set();
  const normalized = [];

  for (const item of rawFindings) {
    if (!item || typeof item !== "object") continue;

    const title = String(item.title || "").trim().slice(0, 140);
    const explanation = String(item.explanation || "").trim().slice(0, 500);
    if (!title || !explanation) continue;

    const rawRecordId = item.recordId ? String(item.recordId).trim() : null;
    const recordId = rawRecordId && validIds.has(rawRecordId) ? rawRecordId : null;

    const patternType = ALLOWED_PATTERN_TYPES.includes(item.patternType)
      ? item.patternType
      : "policy_discrepancy";

    const severity = ALLOWED_SEVERITIES.includes(item.severity) ? item.severity : "medium";
    const riskScore = clampRiskScore(item.riskScore);
    const recommendedAction = String(item.recommendedAction || "Review supporting invoice and verify authorization.")
      .trim()
      .slice(0, 240);

    const fingerprint = buildFlagFingerprint({ recordId, patternType, title });
    if (seenFingerprints.has(fingerprint)) continue;
    seenFingerprints.add(fingerprint);

    normalized.push({
      recordId,
      patternType,
      severity,
      riskScore,
      title,
      explanation,
      recommendedAction,
    });
  }

  return normalized;
}

function buildFlagFingerprint(flag) {
  const rec = flag.recordId ? String(flag.recordId) : "ledger";
  if (flag.recordId) {
    return `${rec}::${flag.patternType}`;
  }
  const slug = String(flag.title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 48);
  return `${rec}::${flag.patternType}::${slug}`;
}

function reconcileAuditFlags(existingFlags = [], incomingFindings = [], meta = {}) {
  const triggerSource = meta.triggerSource === "auto" ? "auto" : "manual";
  const model = meta.model || "gemini-4-hydrogen";
  const now = meta.now instanceof Date ? meta.now : new Date();
  const generateId = typeof meta.generateId === "function" ? meta.generateId : () => `${Date.now()}-${Math.random()}`;

  const existingByKey = new Map();
  for (const flag of existingFlags) {
    existingByKey.set(buildFlagFingerprint(flag), flag);
  }

  const nextFlags = [];
  const matchedKeys = new Set();

  for (const finding of incomingFindings) {
    const key = buildFlagFingerprint(finding);
    matchedKeys.add(key);
    const prev = existingByKey.get(key);

    if (prev) {
      // Preserve human triage decisions (acknowledged/dismissed) across automated re-scans
      nextFlags.push({
        ...prev,
        severity: finding.severity,
        riskScore: finding.riskScore,
        title: finding.title,
        explanation: finding.explanation,
        recommendedAction: finding.recommendedAction,
        triggerSource,
        model,
        updatedAt: now,
      });
    } else {
      nextFlags.push({
        _id: generateId(),
        recordId: finding.recordId,
        patternType: finding.patternType,
        severity: finding.severity,
        riskScore: finding.riskScore,
        title: finding.title,
        explanation: finding.explanation,
        recommendedAction: finding.recommendedAction,
        status: "open",
        triggerSource,
        model,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Keep previously triaged (acknowledged/dismissed) flags for compliance auditability
  for (const [key, prev] of existingByKey.entries()) {
    if (!matchedKeys.has(key) && prev.status !== "open") {
      nextFlags.push(prev);
    }
  }

  return sortAuditFlags(nextFlags);
}

function sortAuditFlags(flags = []) {
  return [...flags].sort((a, b) => {
    const statusDiff = (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9);
    if (statusDiff !== 0) return statusDiff;
    const sevDiff = (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9);
    if (sevDiff !== 0) return sevDiff;
    const scoreDiff = (Number(b.riskScore) || 0) - (Number(a.riskScore) || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });
}

function summarizeAuditFlags(flags = []) {
  let openCount = 0;
  let acknowledgedCount = 0;
  let dismissedCount = 0;
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;

  for (const flag of flags) {
    if (flag.status === "open") {
      openCount += 1;
      if (flag.severity === "high") highCount += 1;
      else if (flag.severity === "medium") mediumCount += 1;
      else lowCount += 1;
    } else if (flag.status === "acknowledged") {
      acknowledgedCount += 1;
    } else if (flag.status === "dismissed") {
      dismissedCount += 1;
    }
  }

  return {
    totalCount: flags.length,
    openCount,
    acknowledgedCount,
    dismissedCount,
    highCount,
    mediumCount,
    lowCount,
  };
}

module.exports = {
  ALLOWED_PATTERN_TYPES,
  ALLOWED_SEVERITIES,
  ALLOWED_FLAG_STATUSES,
  clampRiskScore,
  normalizeGeminiFindings,
  buildFlagFingerprint,
  reconcileAuditFlags,
  sortAuditFlags,
  summarizeAuditFlags,
};
