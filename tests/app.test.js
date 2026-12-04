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
});
