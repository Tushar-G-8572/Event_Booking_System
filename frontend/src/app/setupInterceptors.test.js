import http from "../shared/api/http.js";
import { loggedOut } from "../features/auth/auth.slice.js";
import { setupInterceptors } from "./setupInterceptors.js";

describe("setupInterceptors", () => {
  let eject;
  let dispatch;

  beforeEach(() => {
    dispatch = jest.fn();
    eject = setupInterceptors({ dispatch });
  });

  afterEach(() => {
    if (eject) eject();
  });

  const getRejectedHandler = () => {
    const handlers = http.interceptors.response.handlers;
    return handlers[handlers.length - 1].rejected;
  };

  it("dispatches loggedOut on 401 from non-login requests", async () => {
    const rejected = getRejectedHandler();
    const error = {
      config: { url: "/events" },
      response: { status: 401 },
    };

    await expect(rejected(error)).rejects.toBe(error);
    expect(dispatch).toHaveBeenCalledWith(loggedOut());
  });

  it("does not dispatch loggedOut on 401 from /auth/login", async () => {
    const rejected = getRejectedHandler();
    const error = {
      config: { url: "/auth/login" },
      response: { status: 401 },
    };

    await expect(rejected(error)).rejects.toBe(error);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not dispatch loggedOut on 429", async () => {
    const rejected = getRejectedHandler();
    const error = {
      config: { url: "/events" },
      response: { status: 429, data: { error: { message: "Too many requests" } } },
    };

    await expect(rejected(error)).rejects.toBe(error);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not dispatch loggedOut on 5xx or network errors", async () => {
    const rejected = getRejectedHandler();
    const serverError = { config: { url: "/events" }, response: { status: 503 } };
    const networkError = { config: { url: "/events" }, request: {} };

    await expect(rejected(serverError)).rejects.toBe(serverError);
    await expect(rejected(networkError)).rejects.toBe(networkError);
    expect(dispatch).not.toHaveBeenCalled();
  });
});
