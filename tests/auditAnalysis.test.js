const {
  normalizeGeminiFindings,
  reconcileAuditFlags,
  summarizeAuditFlags,
} = require("../src/modules/audit/auditAnalysis.utils");

describe("Automated Gemini audit analysis pure logic", () => {
  it("normalizes findings, clamps risk scores, filters unknown record IDs, and deduplicates", () => {
    const validIds = new Set(["65f000000000000000000001"]);
    const raw = [
      {
        recordId: "65f000000000000000000001",
        patternType: "outlier_amount",
        severity: "high",
        riskScore: 150,
        title: "Unusual Rent spike",
        explanation: "$9,500 is 6x the historical average.",
        recommendedAction: "Verify wire authorization.",
      },
      // Duplicate recordId + patternType should be deduplicated
      {
        recordId: "65f000000000000000000001",
        patternType: "outlier_amount",
        severity: "medium",
        riskScore: 60,
        title: "Duplicate entry",
        explanation: "Should be ignored.",
      },
      // Hallucinated recordId should become null and unknown patternType falls back safely
      {
        recordId: "hallucinated-id-999",
        patternType: "made_up_type",
        severity: "unknown",
        riskScore: -10,
        title: "Cross-ledger velocity jump",
        explanation: "4 outflows posted in 2 minutes.",
      },
      // Missing title/explanation should be dropped
      {
        recordId: "",
        patternType: "duplicate_suspect",
        severity: "low",
        riskScore: 30,
        title: "",
        explanation: "",
      },
    ];

    const normalized = normalizeGeminiFindings(raw, validIds);
    expect(normalized).toHaveLength(2);
    expect(normalized[0]).toMatchObject({
      recordId: "65f000000000000000000001",
      patternType: "outlier_amount",
      severity: "high",
      riskScore: 100,
    });
    expect(normalized[1]).toMatchObject({
      recordId: null,
      patternType: "policy_discrepancy",
      severity: "medium",
      riskScore: 1,
    });
  });

  it("preserves dismissed and acknowledged triage state across automated re-scans", () => {
    let seq = 1;
    const genId = () => `65f00000000000000000000${seq++}`;

    const initial = reconcileAuditFlags(
      [],
      [
        {
          recordId: "65f000000000000000000001",
          patternType: "duplicate_suspect",
          severity: "high",
          riskScore: 88,
          title: "Possible duplicate invoice",
          explanation: "Two $450 charges on the same day.",
          recommendedAction: "Verify receipt.",
        },
      ],
      { triggerSource: "auto", generateId: genId }
    );

    expect(initial).toHaveLength(1);
    expect(initial[0].status).toBe("open");

    // Reviewer dismisses the flag
    const dismissed = [{ ...initial[0], status: "dismissed", resolvedBy: "Admin User" }];

    // Next automated scan flags the same pattern again plus a brand new finding
    const afterRescan = reconcileAuditFlags(
      dismissed,
      [
        {
          recordId: "65f000000000000000000001",
          patternType: "duplicate_suspect",
          severity: "high",
          riskScore: 90,
          title: "Possible duplicate invoice",
          explanation: "Updated explanation.",
          recommendedAction: "Verify receipt.",
        },
        {
          recordId: "65f000000000000000000002",
          patternType: "split_structuring",
          severity: "medium",
          riskScore: 74,
          title: "Split expenses near budget cap",
          explanation: "Three $160 entries stay just below $500 cap.",
          recommendedAction: "Audit category receipts.",
        },
      ],
      { triggerSource: "auto", generateId: genId }
    );

    expect(afterRescan).toHaveLength(2);
    // Open flag sorts before dismissed flag
    expect(afterRescan[0].status).toBe("open");
    expect(afterRescan[0].patternType).toBe("split_structuring");
    expect(afterRescan[1].status).toBe("dismissed");
    expect(afterRescan[1].resolvedBy).toBe("Admin User");

    const summary = summarizeAuditFlags(afterRescan);
    expect(summary).toEqual({
      totalCount: 2,
      openCount: 1,
      acknowledgedCount: 0,
      dismissedCount: 1,
      highCount: 0,
      mediumCount: 1,
      lowCount: 0,
    });
  });
});
