import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import ProtectedRoute from "./ProtectedRoute.jsx";
import * as useAuthModule from "../hooks/useAuth.js";

jest.mock("../hooks/useAuth.js");

const renderWithRouter = () =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/login" element={<h1>Login page</h1>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<h1>Protected content</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

describe("ProtectedRoute", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows loader while auth status is checking", () => {
    useAuthModule.default.mockReturnValue({
      isChecking: true,
      isAuthenticated: false,
    });

    renderWithRouter();

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("redirects to /login when user is not authenticated", () => {
    useAuthModule.default.mockReturnValue({
      isChecking: false,
      isAuthenticated: false,
    });

    renderWithRouter();

    expect(screen.getByRole("heading", { name: "Login page" })).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("renders protected content when authenticated", () => {
    useAuthModule.default.mockReturnValue({
      isChecking: false,
      isAuthenticated: true,
    });

    renderWithRouter();

    expect(
      screen.getByRole("heading", { name: "Protected content" })
    ).toBeInTheDocument();
  });
});
