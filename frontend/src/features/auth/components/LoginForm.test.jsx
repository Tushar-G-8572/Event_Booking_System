import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import LoginForm from "./LoginForm.jsx";

describe("LoginForm", () => {
  it("validates email and password before submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    render(
      <MemoryRouter>
        <LoginForm onSubmit={onSubmit} error={null} isSubmitting={false} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Valid email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("submits email and password when valid", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    render(
      <MemoryRouter>
        <LoginForm onSubmit={onSubmit} error={null} isSubmitting={false} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Email"), "aarav@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(onSubmit).toHaveBeenCalledWith({
      email: "aarav@example.com",
      password: "password123",
    });
  });

  it("displays server error and disables submit while pending", () => {
    render(
      <MemoryRouter>
        <LoginForm
          onSubmit={jest.fn()}
          error="Invalid credentials"
          isSubmitting={true}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Invalid credentials");
    expect(screen.getByRole("button", { name: /logging in/i })).toBeDisabled();
  });
});
