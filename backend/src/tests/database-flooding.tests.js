import { beforeEach, describe, expect, it, jest } from "@jest/globals";

class FakeRedis {
  constructor() {
    this.values = new Map();
    this.failReads = false;
  }

  async get(key) {
    if (this.failReads) throw new Error("redis unavailable");
    return this.values.has(key) ? this.values.get(key) : null;
  }

  async set(key, value, ...args) {
    this.values.set(key, value);
    return "OK";
  }

  async del(key) {
    this.values.delete(key);
  }

  async eval() {
    return 1;
  }
}

const fakeRedis = new FakeRedis();

jest.unstable_mockModule("../config/redis.config.js", () => ({
  default: fakeRedis,
}));

const findOne = jest.fn();
const create = jest.fn();
const findById = jest.fn();

jest.unstable_mockModule("../models/user.model.js", () => ({
  default: {
    findOne,
    create,
    findById,
  },
}));

const find = jest.fn();
const countDocuments = jest.fn();
jest.unstable_mockModule("../models/event.model.js", () => ({
  default: {
    find,
    countDocuments,
  },
}));

const verifyToken = jest.fn((token) =>
  token === "valid-token"
    ? { sub: "507f1f77bcf86cd799439011", role: "user" }
    : token === "missing-token"
      ? { sub: "507f1f77bcf86cd799439012", role: "user" }
      : null,
);
const generateToken = jest.fn(() => "valid-token");

jest.unstable_mockModule("../utils/token.js", () => ({
  generateToken,
  verifyToken,
}));

const { loginUser, registerUser } = await import("../services/auth.service.js");
const { authMiddleware } = await import("../middlewares/auth.middleware.js");
const { searchEvents } = await import("../services/event.service.js");

beforeEach(() => {
  jest.clearAllMocks();
  fakeRedis.values.clear();
  fakeRedis.failReads = false;
});

describe("T7.3 database-flood guards", () => {
  it("remembers a repeated unknown login email instead of querying MongoDB twice", async () => {
    findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    });

    await expect(
      loginUser({ email: "missing@example.com", password: "password123" }),
    ).rejects.toMatchObject({ statusCode: 401 });
    await expect(
      loginUser({ email: "missing@example.com", password: "password123" }),
    ).rejects.toMatchObject({ statusCode: 401 });

    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it("caches authenticated users and missing user IDs without caching password data", async () => {
    findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: "507f1f77bcf86cd799439011",
        name: "Cached User",
        email: "cached@example.com",
        role: "user",
      }),
    });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const req = {
        headers: { authorization: "Bearer valid-token" },
        cookies: {},
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
      };
      const next = jest.fn();
      await authMiddleware(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
    }

    expect(findById).toHaveBeenCalledTimes(1);
    const cached = JSON.parse(
      fakeRedis.values.get("user:507f1f77bcf86cd799439011"),
    );
    expect(cached).toEqual({
      id: "507f1f77bcf86cd799439011",
      name: "Cached User",
      email: "cached@example.com",
      role: "user",
    });
    expect(cached.password).toBeUndefined();

    findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await authMiddleware(
        {
          headers: { authorization: "Bearer missing-token" },
          cookies: {},
        },
        { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() },
        jest.fn(),
      );
    }
    expect(findById).toHaveBeenCalledTimes(2);
  });

  it("rejects a bad signature before Redis or MongoDB lookup", async () => {
    const getSpy = jest.spyOn(fakeRedis, "get");
    const req = {
      headers: { authorization: "Bearer bad-token" },
      cookies: {},
    };
    await authMiddleware(
      req,
      { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() },
      jest.fn(),
    );

    expect(getSpy).not.toHaveBeenCalled();
    expect(findById).not.toHaveBeenCalled();
  });

  it("uses the same search cache key for extra parameters and caches empty results", async () => {
    const chain = {
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
    };
    find.mockReturnValue(chain);
    countDocuments.mockResolvedValue(0);

    await searchEvents({ name: "  nobody  ", ignored: "one" });
    await searchEvents({ name: "nobody", ignored: "two" });

    const searchKeys = [...fakeRedis.values.keys()].filter((key) =>
      key.startsWith("events:v"),
    );
    expect(searchKeys).toHaveLength(1);
  });

  it("rejects text longer than 100 characters and minimum prices above maximum", async () => {
    await expect(searchEvents({ name: "x".repeat(101) })).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(
      searchEvents({ minPrice: "500", maxPrice: "100" }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("removes an unknown-email cache entry when that email registers", async () => {
    const email = "new-user@example.com";
    const crypto = await import("crypto");
    const key = `auth:missing:${crypto.createHash("sha256").update(email).digest("hex")}`;
    fakeRedis.values.set(key, "1");

    findOne.mockReset();
    findOne.mockResolvedValueOnce(null);
    create.mockResolvedValue({
      _id: "507f1f77bcf86cd799439013",
      name: "New User",
      email,
      role: "user",
    });

    await registerUser({
      name: "New User",
      email,
      password: "password123",
    });
    expect(fakeRedis.values.has(key)).toBe(false);

    const loggedInUser = {
      _id: "507f1f77bcf86cd799439013",
      name: "New User",
      email,
      role: "user",
      comparePassword: jest.fn().mockResolvedValue(true),
    };
    findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(loggedInUser),
    });
    await expect(
      loginUser({ email, password: "password123" }),
    ).resolves.toHaveProperty("token");
  });

  it("falls back to MongoDB when Redis reads fail", async () => {
    fakeRedis.failReads = true;
    findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    });

    await expect(
      loginUser({ email: "redis-down@example.com", password: "password123" }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(findOne).toHaveBeenCalledTimes(1);
  });
});
