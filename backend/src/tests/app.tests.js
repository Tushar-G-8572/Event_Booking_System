import { describe, expect, it, jest } from "@jest/globals";
import request from "supertest";

const { default: app } = await import("../app.js");
const { default: errorMiddleware } = await import("../middlewares/error.middleware.js");
const { default: ApiError } = await import("../utils/ApiError.js");

const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.headersSent = false;
  return res;
};

describe("Backend scaffold", () => {
  it("returns health status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true });
  });

  it("returns NOT_FOUND for an unknown route", async () => {
    const response = await request(app).get("/api/unknown-route");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
      },
    });
  });

  it("returns a known ApiError status and code", () => {
    const error = new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Health dependency unavailable",
    );

    const res = mockResponse();
    const next = jest.fn();

    errorMiddleware(error, {}, res, next);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Health dependency unavailable",
      },
    });
  });

  it("hides unknown errors and returns INTERNAL_ERROR", () => {
    const res = mockResponse();
    const next = jest.fn();

    errorMiddleware(new Error("database password"), {}, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  });
});
