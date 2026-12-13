import { render, screen } from "@testing-library/react";
import * as authApi from "../features/auth/api/auth.api.js";
import App from "./App.jsx";

jest.mock("../features/auth/api/auth.api.js");

describe("App", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
  });

  it("hydrates an authenticated user and renders the upcoming events heading", async () => {
    authApi.fetchCurrentUser.mockResolvedValue({
      user: { id: "u1", name: "Aarav", email: "aarav@example.com" },
    });

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Upcoming events" })
    ).toBeInTheDocument();
  });

  it("redirects unauthenticated users to the login screen after hydration fails", async () => {
    authApi.fetchCurrentUser.mockRejectedValue({
      response: { status: 401, data: { message: "Authentication required" } },
    });

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Log in" })
    ).toBeInTheDocument();
  });

  it("shows a retry screen for 429 hydration failures", async () => {
    window.localStorage.setItem("token", "saved-token");
    authApi.fetchCurrentUser.mockRejectedValue({
      response: { status: 429, data: { error: { message: "Too many requests" } } },
    });

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests");
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
