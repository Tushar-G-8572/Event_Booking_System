
import { jest, describe, it, expect, beforeEach } from "@jest/globals";
import request from "supertest";

jest.unstable_mockModule("../models/user.model.js", () => ({
  default: {
    findOne: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
  },
}));


jest.unstable_mockModule("../utils/token.js", () => ({
  generateToken: jest.fn(() => "mock-jwt-token"),
  verifyToken: jest.fn(),
}));

const { default: userModel } = await import("../models/user.model.js");
const { generateToken, verifyToken } = await import("../utils/token.js");
const { default: app } = await import("../app.js");
const { authMiddleware } = await import("../middlewares/auth.middleware.js");
const { requireRole } = await import("../middlewares/role.middleware.js");

const {
  registerController,
  loginController,
  getMeController,
  logoutController,
} = await import("../controllers/auth.controller.js");

// Mock Express request and response
const mockResponse = () => {
  const res = {};

  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);

  return res;
};

describe("User Controller Tests", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      body: {},
      user: { id: "user123" },
    };

    res = mockResponse();
    next = jest.fn();
  });

  // ---------------- REGISTER ----------------

  describe("registerController", () => {
    it("should return 409 if user already exists", async () => {
      req.body = {
        name: "Tushar",
        email: "test@gmail.com",
        password: "password123",
        role: "admin",
      };

      userModel.findOne.mockResolvedValue({
        email: "test@gmail.com",
      });

      await registerController(req, res, next);

      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: "EMAIL_TAKEN",
            message: expect.any(String),
          }),
        }),
      );
      expect(userModel.create).not.toHaveBeenCalled();
    });

    it("should register a new user successfully", async () => {
      req.body = {
        name: "Tushar",
        email: "test@gmail.com",
        password: "password123",
      };

      const mockUser = {
        _id: "user123",
        name: "Tushar",
        email: "test@gmail.com",
        role: "user",
        role: "user",
      };

      userModel.findOne.mockResolvedValue(null);
      userModel.create.mockResolvedValue(mockUser);

      await registerController(req, res, next);

      expect(userModel.create).toHaveBeenCalledWith({
        name: "Tushar",
        email: "test@gmail.com",
        password: "password123",
        role: "user",
      });

      expect(generateToken).toHaveBeenCalledWith(
        expect.objectContaining({ role: "user" })
      );
      expect(res.cookie).toHaveBeenCalledWith(
        "token",
        "mock-jwt-token",
        expect.any(Object)
      );

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: "User registered successfully",
        user: {
          name: "Tushar",
          email: "test@gmail.com",
          id: "user123",
          role: "user",
          role: "user",
        },
        token: "mock-jwt-token",
      });
    });
  });

  // ---------------- LOGIN ----------------

  describe("loginController", () => {
    it("should return 401 if user does not exist", async () => {
      req.body = {
        email: "test@gmail.com",
        password: "password123",
      };

      userModel.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(null),
      });

      await loginController(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password",
        },
      });
    });

    describe("Auth route validation", () => {
      it("rejects invalid registration data before reaching the controller", async () => {
        const response = await request(app)
          .post("/api/auth/register")
          .send({ name: "", email: "invalid", password: "123" });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
        expect(userModel.findOne).not.toHaveBeenCalled();
      });

      it("rejects invalid login data before reaching the controller", async () => {
        const response = await request(app)
          .post("/api/auth/login")
          .send({ email: "invalid", password: "" });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe("VALIDATION_ERROR");
        expect(userModel.findOne).not.toHaveBeenCalled();
      });
    });

    it("should return 401 if password is incorrect", async () => {
      req.body = {
        email: "test@gmail.com",
        password: "wrongpassword",
      };

      const mockUser = {
        comparePassword: jest.fn().mockResolvedValue(false),
      };

      userModel.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      await loginController(req, res, next);

      expect(mockUser.comparePassword).toHaveBeenCalledWith(
        "wrongpassword"
      );

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password",
        },
      });
    });

    it("should login successfully with valid credentials", async () => {
      req.body = {
        email: "test@gmail.com",
        password: "password123",
      };

      const mockUser = {
        _id: "user123",
        name: "Tushar",
        email: "test@gmail.com",
        role: "user",
        comparePassword: jest.fn().mockResolvedValue(true),
      };

      userModel.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      await loginController(req, res, next);

      expect(generateToken).toHaveBeenCalledWith(
        expect.objectContaining({ role: "user" })
      );
      expect(mockUser.comparePassword).toHaveBeenCalledWith(
        "password123"
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.cookie).toHaveBeenCalledWith(
        "token",
        "mock-jwt-token",
        expect.any(Object)
      );

      expect(res.json).toHaveBeenCalledWith({
        message: "User logged in successfully",
        user: {
          name: "Tushar",
          email: "test@gmail.com",
          id: "user123",
          role: "user",
        },
        token: "mock-jwt-token",
      });
    });

    describe("authMiddleware", () => {
      it("rejects a request without an authentication header or cookie", async () => {
        const req = {
          headers: {},
          cookies: {},
        };
        const res = mockResponse();
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
      });

      it("rejects a token for a deleted user", async () => {
        verifyToken.mockReturnValue({ sub: "deleted-user", role: "user" });
        userModel.findById.mockReturnValue({
          select: jest.fn().mockResolvedValue(null),
        });

        const req = {
          headers: { authorization: "Bearer signed-token" },
          cookies: {},
        };
        const res = mockResponse();
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
      });

      it("uses sub claims and sets req.user", async () => {
        verifyToken.mockReturnValue({ sub: "507f1f77bcf86cd799439011", role: "admin" });
        userModel.findById.mockReturnValue({
          select: jest.fn().mockResolvedValue({
            _id: "507f1f77bcf86cd799439011",
            name: "Test Admin",
            email: "admin@example.com",
            role: "admin",
          }),
        });

        const req = {
          headers: { authorization: "Bearer signed-token" },
          cookies: {},
        };
        const res = mockResponse();
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(req.user).toEqual({
          id: "507f1f77bcf86cd799439011",
          name: "Test Admin",
          email: "admin@example.com",
          role: "admin",
        });
        expect(next).toHaveBeenCalled();
      });

      it("verifies the bearer token through token.js and sets the current user", async () => {
        verifyToken.mockReturnValue({ id: "507f1f77bcf86cd799439012", role: "user" });
        userModel.findById.mockReturnValue({
          select: jest.fn().mockResolvedValue({
            _id: "507f1f77bcf86cd799439012",
            name: "Test User",
            email: "user@example.com",
            role: "user",
          }),
        });

        const req = {
          headers: { authorization: "Bearer signed-token" },
          cookies: {},
        };
        const res = mockResponse();
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(verifyToken).toHaveBeenCalledWith("signed-token");
        expect(req.user).toEqual({
          id: "507f1f77bcf86cd799439012",
          name: "Test User",
          email: "user@example.com",
          role: "user",
        });
        expect(next).toHaveBeenCalled();
      });

      it("rejects a token that token.js cannot verify", async () => {
        verifyToken.mockReturnValue(null);

        const req = {
          headers: {},
          cookies: { token: "invalid-token" },
        };
        const res = mockResponse();
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(userModel.findById).not.toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
      });
    });
  });

  describe("requireRole", () => {
    it("rejects a user without the required role", () => {
      const middleware = requireRole("admin");
      const req = { user: { id: "user123", role: "user" } };
      const res = mockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it("passes an admin through", () => {
      const middleware = requireRole("admin");
      const req = { user: { id: "admin123", role: "admin" } };
      const res = mockResponse();
      const next = jest.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  // ---------------- GET ME ----------------

  describe("getMeController", () => {
    it("should return 401 if user is not authenticated", async () => {
      req.user = undefined;

      await getMeController(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("should return 404 if user does not exist", async () => {
      userModel.findById.mockResolvedValue(null);

      await getMeController(req, res, next);

      expect(userModel.findById).toHaveBeenCalledWith("user123");
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("should return user details successfully", async () => {
      const mockUser = {
        _id: "user123",
        name: "Tushar",
        email: "test@gmail.com",
      };

      userModel.findById.mockResolvedValue(mockUser);

      await getMeController(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "User found",
        user: {
          name: "Tushar",
          email: "test@gmail.com",
          id: "user123",
        },
      });
    });
  });

  // ---------------- LOGOUT ----------------

  describe("logoutController", () => {
    it("should clear the token cookie and return 200", async () => {
      await logoutController(req, res);

      expect(res.clearCookie).toHaveBeenCalledWith("token", {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Logged out successfully",
      });
    });

    it("clears cookie via POST /api/auth/logout", async () => {
      const response = await request(app).post("/api/auth/logout");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: "Logged out successfully" });
      expect(response.headers["set-cookie"]).toBeDefined();
      expect(response.headers["set-cookie"][0]).toContain("token=;");
    });
  });
});
