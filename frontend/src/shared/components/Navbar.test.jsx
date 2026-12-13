import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import Navbar from "./Navbar.jsx";

describe("Navbar", () => {
  it("renders Events, My bookings, user name, and calls onLogout", async () => {
    const user = userEvent.setup();
    const onLogout = jest.fn();

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Navbar
          user={{ id: "u1", name: "Aarav Sharma", email: "aarav@example.com" }}
          onLogout={onLogout}
          isLoggingOut={false}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute(
      "href",
      "/"
    );
    expect(screen.getByRole("link", { name: "My bookings" })).toHaveAttribute(
      "href",
      "/my-bookings"
    );
    expect(screen.getByText("Aarav Sharma")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it("renders Log in link when user is null", () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Navbar user={null} onLogout={jest.fn()} isLoggingOut={false} />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(
      screen.queryByRole("button", { name: "Log out" })
    ).not.toBeInTheDocument();
  });
});
