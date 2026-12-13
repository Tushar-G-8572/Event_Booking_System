import { configureStore } from "@reduxjs/toolkit";
import authReducer, {
  clearAuthError,
  hydrateAuth,
  loggedOut,
  login,
  logout,
  register,
} from "./auth.slice.js";
import * as authApi from "./api/auth.api.js";

jest.mock("./api/auth.api.js");

const createTestStore = (preloadedAuth) =>
  configureStore({
    reducer: { auth: authReducer },
    ...(preloadedAuth ? { preloadedState: { auth: preloadedAuth } } : {}),
  });

describe("auth.slice", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
  });

  it("starts in checking status", () => {
    const store = createTestStore();
    expect(store.getState().auth).toEqual({
      user: null,
      token: null,
      status: "checking",
      error: null,
      isSubmitting: false,
    });
  });

  describe("hydrateAuth", () => {
    it("sets authenticated user when /auth/me succeeds", async () => {
      const user = {
        id: "u1",
        name: "Aarav",
        email: "aarav@example.com",
        role: "user",
      };
      authApi.fetchCurrentUser.mockResolvedValue({ user });

      const store = createTestStore();
      await store.dispatch(hydrateAuth());

      expect(store.getState().auth).toEqual({
        user,
        token: null,
        status: "authenticated",
        error: null,
        isSubmitting: false,
      });
    });

    it("sets guest status without form error when /auth/me fails", async () => {
      authApi.fetchCurrentUser.mockRejectedValue({
        response: { status: 401, data: { message: "Authentication required" } },
      });

      const store = createTestStore();
      await store.dispatch(hydrateAuth());

      expect(store.getState().auth).toEqual({
        user: null,
        token: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });
    });

    it("preserves the token and offers retry on 429", async () => {
      window.localStorage.setItem("token", "saved-token");
      authApi.fetchCurrentUser.mockRejectedValue({
        response: { status: 429, data: { error: { message: "Too many requests" } } },
      });

      const store = createTestStore({
        user: null,
        token: "saved-token",
        status: "checking",
        error: null,
        isSubmitting: false,
      });
      await store.dispatch(hydrateAuth());

      expect(store.getState().auth).toEqual({
        user: null,
        token: "saved-token",
        status: "recovery",
        error: "Too many requests",
        isSubmitting: false,
      });
    });

    it("preserves the token on 5xx and network errors", async () => {
      window.localStorage.setItem("token", "saved-token");
      authApi.fetchCurrentUser.mockRejectedValue({
        response: { status: 503, data: { message: "Service unavailable" } },
      });
      const store = createTestStore({
        user: null,
        token: "saved-token",
        status: "checking",
        error: null,
        isSubmitting: false,
      });

      await store.dispatch(hydrateAuth());
      expect(store.getState().auth.token).toBe("saved-token");
      expect(store.getState().auth.status).toBe("recovery");
      expect(store.getState().auth.error).toBe("Service unavailable");

      authApi.fetchCurrentUser.mockRejectedValue({ request: {} });
      await store.dispatch(hydrateAuth());
      expect(store.getState().auth.token).toBe("saved-token");
      expect(store.getState().auth.status).toBe("recovery");
    });
  });

  describe("login", () => {
    it("sets authenticated user on login success", async () => {
      const user = { id: "u1", name: "Aarav", email: "aarav@example.com" };
      authApi.loginUser.mockResolvedValue({ user });

      const store = createTestStore({
        user: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });

      await store.dispatch(
        login({ email: "aarav@example.com", password: "password123" })
      );

      expect(authApi.loginUser).toHaveBeenCalledWith({
        email: "aarav@example.com",
        password: "password123",
      });
      expect(store.getState().auth).toEqual({
        user,
        token: null,
        status: "authenticated",
        error: null,
        isSubmitting: false,
      });
    });

    it("stores server error and stays guest on login failure", async () => {
      authApi.loginUser.mockRejectedValue({
        response: { status: 401, data: { message: "Invalid credentials" } },
      });

      const store = createTestStore({
        user: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });

      await store.dispatch(
        login({ email: "aarav@example.com", password: "wrong" })
      );

      expect(store.getState().auth).toEqual({
        user: null,
        token: null,
        status: "guest",
        error: "Invalid credentials",
        isSubmitting: false,
      });
    });
  });

  describe("register", () => {
    it("sets authenticated user on register success", async () => {
      const user = { id: "u2", name: "Maya", email: "maya@example.com" };
      authApi.registerUser.mockResolvedValue({ user });

      const store = createTestStore({
        user: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });

      await store.dispatch(
        register({
          name: "Maya",
          email: "maya@example.com",
          password: "password123",
        })
      );

      expect(store.getState().auth).toEqual({
        user,
        token: null,
        status: "authenticated",
        error: null,
        isSubmitting: false,
      });
    });

    it("extracts express-validator errors on register failure", async () => {
      authApi.registerUser.mockRejectedValue({
        response: {
          status: 400,
          data: { errors: [{ msg: "Valid email is required" }] },
        },
      });

      const store = createTestStore({
        user: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });

      await store.dispatch(
        register({ name: "Maya", email: "bad", password: "password123" })
      );

      expect(store.getState().auth.error).toBe("Valid email is required");
      expect(store.getState().auth.status).toBe("guest");
    });
  });

  describe("logout and loggedOut", () => {
    it("clears user and sets guest on logout", async () => {
      authApi.logoutUser.mockResolvedValue({ message: "Logged out successfully" });

      const store = createTestStore({
        user: { id: "u1", name: "Aarav", email: "aarav@example.com" },
        status: "authenticated",
        error: null,
        isSubmitting: false,
      });

      await store.dispatch(logout());

      expect(authApi.logoutUser).toHaveBeenCalledTimes(1);
      expect(store.getState().auth).toEqual({
        user: null,
        token: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });
    });

    it("clears user on loggedOut and clears error on clearAuthError", () => {
      const store = createTestStore({
        user: { id: "u1", name: "Aarav", email: "aarav@example.com" },
        status: "authenticated",
        error: "Some error",
        isSubmitting: false,
      });

      store.dispatch(clearAuthError());
      expect(store.getState().auth.error).toBeNull();

      store.dispatch(loggedOut());
      expect(store.getState().auth).toEqual({
        user: null,
        token: null,
        status: "guest",
        error: null,
        isSubmitting: false,
      });
    });
  });
});
