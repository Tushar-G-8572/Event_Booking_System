import { describe, expect, it, jest } from "@jest/globals";
import crypto from "crypto";
import User from "../models/user.model.js";

const redisValues = new Set();
const redisClient = {
  del: jest.fn(async (key) => redisValues.delete(key)),
};

jest.unstable_mockModule("../config/redis.config.js", () => ({
  default: redisClient,
}));

describe("Admin seed script", () => {
  it("creates an admin and remains idempotent", async () => {
    process.env.ADMIN_NAME = "Admin";
    process.env.ADMIN_EMAIL = "admin@example.com";
    process.env.ADMIN_PASSWORD = "Admin123!";

    const { seedAdmin } = await import("../../scripts/seed-admin.js");
    const normalizedEmail = "admin@example.com";
    const missingEmailKey = `auth:missing:${crypto
      .createHash("sha256")
      .update(normalizedEmail)
      .digest("hex")}`;
    redisValues.add(missingEmailKey);

    await seedAdmin();
    await seedAdmin();

    const admins = await User.find({ role: "admin" });
    expect(admins).toHaveLength(1);
    expect(admins[0].name).toBe("Admin");
    expect(admins[0].email).toBe("admin@example.com");
    expect(redisClient.del).toHaveBeenCalledWith(missingEmailKey);
    expect(redisValues.has(missingEmailKey)).toBe(false);
  });
});
