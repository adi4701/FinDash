const request = require("supertest");
const app = require("../src/app");
const { buildAllowedOrigins, normalizeOrigin } = require("../src/config/cors");

describe("Automatic CORS origin resolution", () => {
  test("normalizeOrigin accepts valid http/https origins and rejects invalid schemes", () => {
    expect(normalizeOrigin("https://example.run.app/path?foo=1")).toBe("https://example.run.app");
    expect(normalizeOrigin("http://localhost:3000/")).toBe("http://localhost:3000");
    expect(normalizeOrigin("javascript:alert(1)")).toBeNull();
    expect(normalizeOrigin("null")).toBeNull();
  });

  test("buildAllowedOrigins derives defaults from APP_URL, CORS_ORIGIN, and PORT", () => {
    const origins = buildAllowedOrigins({
      PORT: 3000,
      APP_URL: "https://preview-demo.run.app",
      CORS_ORIGIN: "https://finance.example.com/",
    });
    expect(origins.has("https://preview-demo.run.app")).toBe(true);
    expect(origins.has("https://finance.example.com")).toBe(true);
    expect(origins.has("http://localhost:3000")).toBe(true);
  });

  test("allows same-origin HTTPS requests matching X-Forwarded-Host automatically", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("X-Forwarded-Proto", "https")
      .set("X-Forwarded-Host", "custom-deploy.run.app")
      .set("Origin", "https://custom-deploy.run.app");

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe("https://custom-deploy.run.app");
  });

  test("blocks arbitrary third-party cross-origin requests without emitting wildcard", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("X-Forwarded-Proto", "https")
      .set("X-Forwarded-Host", "custom-deploy.run.app")
      .set("Origin", "https://untrusted-attacker.example");

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
