import { afterEach, describe, expect, it } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.RATE_LIMIT_LOGIN = "2";
process.env.RATE_LIMIT_REGISTER = "2";
process.env.RATE_LIMIT_SEARCH = "2";
process.env.RATE_LIMIT_GENERAL = "100";
process.env.TRUST_PROXY = "off";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.model.js");
const { generateToken } = await import("../utils/token.js");

afterEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) =>
      collection.deleteMany({}),
    ),
  );
});

describe("T7.2 endpoint rate limits", () => {
  it("uses the standard 429 shape and headers for search", async () => {
    const user = await User.create({
      name: "Search User",
      email: "search@example.com",
      password: "password123",
      role: "user",
    });
    const token = generateToken(user);

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await request(app)
        .get("/api/events/search")
        .set("Authorization", `Bearer ${token}`);
      expect(response.status).toBe(200);
    }

    const blocked = await request(app)
      .get("/api/events/search");
    expect(blocked.status).toBe(429);
    expect(blocked.body.success).toBe(false);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
    expect(blocked.headers).toHaveProperty("ratelimit");
    expect(blocked.headers).not.toHaveProperty("x-ratelimit-limit");
  });

  it("skips successful logins and limits failed login attempts", async () => {
    const user = await User.create({
      name: "Login User",
      email: "login@example.com",
      password: "password123",
      role: "user",
    });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "login@example.com", password: "password123" });
      expect(response.status).toBe(200);
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "missing@example.com", password: "wrong-password" });
      expect(response.status).toBe(401);
    }

    const blocked = await request(app)
      .post("/api/auth/login")
      .send({ email: "missing@example.com", password: "wrong-password" });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });

  it("limits successful register requests as well", async () => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          name: `Register User ${attempt}`,
          email: `register${attempt}@example.com`,
          password: "password123",
        });
      expect(response.status).toBe(201);
    }

    const blocked = await request(app)
      .post("/api/auth/register")
      .send({
        name: "",
        email: "invalid",
        password: "1",
      });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });
});
