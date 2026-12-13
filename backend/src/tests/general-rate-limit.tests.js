import { describe, expect, it } from "@jest/globals";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.RATE_LIMIT_GENERAL = "2";
process.env.TRUST_PROXY = "off";

const { default: app } = await import("../app.js");

describe("T7.2 general and health rate limits", () => {
  it("does not count health routes and limits the general API", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).get("/api/health");
      expect(response.status).toBe(200);
    }

    const first = await request(app).get("/api/not-a-route");
    const second = await request(app).get("/api/not-another-route");
    expect(first.status).toBe(404);
    expect(second.status).toBe(404);

    const blocked = await request(app).get("/api/unknown-after-limit");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });
});
