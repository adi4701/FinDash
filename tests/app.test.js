process.env.PORT = "4001";
process.env.MONGODB_URI = "";
process.env.JWT_SECRET = "test_secret_for_ci_only_12345";
process.env.JWT_EXPIRES_IN = "1d";
process.env.BCRYPT_SALT_ROUNDS = "4";

const request = require("supertest");
const app = require("../src/app");
const memoryStore = require("../src/config/memoryStore");

describe("App smoke & integration tests", () => {
  beforeEach(() => {
    memoryStore.resetStore();
  });

  it("returns health response", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it("rejects invalid login payload", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("requires auth on records endpoint", async () => {
    const response = await request(app).get("/api/v1/records");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("supports one-time admin bootstrap, login, dashboard summary, and records CRUD", async () => {
    const statusBefore = await request(app).get("/api/v1/auth/bootstrap-status");
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body.data.needsSetup).toBe(true);

    const claim = await request(app)
      .post("/api/v1/auth/bootstrap")
      .send({ email: "admin@findash.local", password: "TestPassword123" });
    expect(claim.status).toBe(201);
    expect(claim.body.data.token).toBeTruthy();

    const secondClaim = await request(app)
      .post("/api/v1/auth/bootstrap")
      .send({ email: "admin@findash.local", password: "AnotherPassword123" });
    expect(secondClaim.status).toBe(409);

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@findash.local", password: "TestPassword123" });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token;

    const summaryRes = await request(app)
      .get("/api/v1/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.totalIncome).toBe(5700);
    expect(summaryRes.body.data.totalExpenses).toBe(1650);
    expect(summaryRes.body.data.netBalance).toBe(4050);

    const listRes = await request(app)
      .get("/api/v1/records?page=1&limit=10")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(4);

    const createRes = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${token}`)
      .send({
        amount: 250,
        type: "expense",
        category: "Utilities",
        date: new Date().toISOString(),
        notes: "Electric bill",
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.category).toBe("Utilities");
  });

  it("supports v2.0 budgets, deterministic insights, audit trail, formula-safe CSV export, and AI validation", async () => {
    const claim = await request(app)
      .post("/api/v1/auth/bootstrap")
      .send({ email: "admin@findash.local", password: "TestPassword123" });
    const token = claim.body.data.token;

    // 1. Budgets CRUD & utilization calculation
    const budgetsInitial = await request(app)
      .get("/api/v1/budgets")
      .set("Authorization", `Bearer ${token}`);
    expect(budgetsInitial.status).toBe(200);
    expect(budgetsInitial.body.data.length).toBeGreaterThanOrEqual(3);

    const createBudget = await request(app)
      .post("/api/v1/budgets")
      .set("Authorization", `Bearer ${token}`)
      .send({ category: "Utilities", monthlyLimit: 200 });
    expect(createBudget.status).toBe(201);
    expect(createBudget.body.data.category).toBe("Utilities");

    // Create an expense that exceeds Utilities budget & includes a CSV formula injection attempt
    const expRes = await request(app)
      .post("/api/v1/records")
      .set("Authorization", `Bearer ${token}`)
      .send({
        amount: 320,
        type: "expense",
        category: "Utilities",
        date: new Date().toISOString(),
        notes: "=CMD|' /C calc'!A0",
      });
    expect(expRes.status).toBe(201);

    // 2. Insights overview detects exceeded budget and computes operating margin
    const insightsRes = await request(app)
      .get("/api/v1/insights/overview")
      .set("Authorization", `Bearer ${token}`);
    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.data.metrics.operatingMargin).not.toBeNull();
    expect(
      insightsRes.body.data.anomalies.some(
        (a) => a.type === "budget_exceeded" && a.category === "Utilities"
      )
    ).toBe(true);

    // 3. CSV export neutralizes leading '=' formula cells
    const csvRes = await request(app)
      .get("/api/v1/records/export")
      .set("Authorization", `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("Date,Type,Category,Amount,Notes");
    expect(csvRes.text).toContain("'=CMD");

    // 4. Audit trail captured budget creation, record creation, and CSV export
    const auditRes = await request(app)
      .get("/api/v1/audit?limit=20")
      .set("Authorization", `Bearer ${token}`);
    expect(auditRes.status).toBe(200);
    const actions = auditRes.body.data.map((item) => item.action);
    expect(actions).toContain("record.created");
    expect(actions).toContain("record.exported");
    expect(actions).toContain("budget.saved");

    // Delete budget cleanup
    const delBudget = await request(app)
      .delete(`/api/v1/budgets/${createBudget.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delBudget.status).toBe(200);

    // 5. AI Smart Capture rejects empty payloads (400) and cleanly reports missing API key (503) when unset
    const emptyAi = await request(app)
      .post("/api/v1/ai/parse-entry")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(emptyAi.status).toBe(400);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const noKeyAi = await request(app)
        .post("/api/v1/ai/parse-entry")
        .set("Authorization", `Bearer ${token}`)
        .send({ text: "Paid AWS $320 today for EC2 hosting" });
      expect(noKeyAi.status).toBe(503);

      // Automated audit endpoints: list anomalies, transparent 503 on scan without API key, and flag triage
      const anomaliesBefore = await request(app)
        .get("/api/v1/audit/anomalies")
        .set("Authorization", `Bearer ${token}`);
      expect(anomaliesBefore.status).toBe(200);
      expect(anomaliesBefore.body.data.lastScan.status).toBe("idle");

      const scanNoKey = await request(app)
        .post("/api/v1/audit/scan")
        .set("Authorization", `Bearer ${token}`);
      expect(scanNoKey.status).toBe(503);

      const anomaliesAfterFail = await request(app)
        .get("/api/v1/audit/anomalies")
        .set("Authorization", `Bearer ${token}`);
      expect(anomaliesAfterFail.status).toBe(200);
      expect(anomaliesAfterFail.body.data.lastScan.status).toBe("failed");

      // Persist a flag in memoryStore and verify triage PATCH updates status & writes audit event
      const flagId = memoryStore.generateObjectId();
      const firstRecord = memoryStore.getAllRecords()[0];
      memoryStore.replaceAuditFlags([
        {
          _id: flagId,
          recordId: firstRecord._id,
          patternType: "outlier_amount",
          severity: "high",
          riskScore: 91,
          title: "Outlier outflow detected",
          explanation: "Exceeds category baseline by 3.2x.",
          recommendedAction: "Verify approval memo.",
          status: "open",
          triggerSource: "auto",
          model: "gemini-4-hydrogen",
          resolvedBy: null,
          resolvedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      const triageRes = await request(app)
        .patch(`/api/v1/audit/anomalies/${flagId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ status: "acknowledged" });
      expect(triageRes.status).toBe(200);
      expect(triageRes.body.data.status).toBe("acknowledged");
      expect(triageRes.body.data.record.category).toBe(firstRecord.category);

      const auditAfterTriage = await request(app)
        .get("/api/v1/audit?entityType=ai&limit=10")
        .set("Authorization", `Bearer ${token}`);
      expect(auditAfterTriage.status).toBe(200);
      expect(auditAfterTriage.body.data.some((e) => e.action === "audit.flag_triaged")).toBe(true);
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
