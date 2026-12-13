import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import GuestRoute from "./GuestRoute.jsx";
import * as useAuthModule from "../hooks/useAuth.js";

jest.mock("../hooks/useAuth.js");

const renderWithRouter = () =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/" element={<h1>Events home</h1>} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<h1>Guest login</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

describe("GuestRoute", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows loader while checking session", () => {
    useAuthModule.default.mockReturnValue({
      isChecking: true,
      isAuthenticated: false,
    });

    renderWithRouter();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("redirects authenticated users to /", () => {
    useAuthModule.default.mockReturnValue({
      isChecking: false,
      isAuthenticated: true,
    });

    renderWithRouter();
    expect(screen.getByRole("heading", { name: "Events home" })).toBeInTheDocument();
  });

  it("renders guest route for unauthenticated users", () => {
    useAuthModule.default.mockReturnValue({
      isChecking: false,
      isAuthenticated: false,
    });

    renderWithRouter();
    expect(screen.getByRole("heading", { name: "Guest login" })).toBeInTheDocument();
  });
});
