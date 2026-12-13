import { describe, expect, it } from "@jest/globals";

process.env.JWT_SECRET = "test-jwt-secret";

const { signToken, verifyToken } = await import("../utils/jwt.js");

describe("token utilities", () => {
  it("includes the user's role in the generated token", () => {
    const token = signToken({ _id: "user123", role: "admin" });

    expect(verifyToken(token)).toEqual(
      expect.objectContaining({ sub: "user123", role: "admin" })
    );
  });
});
