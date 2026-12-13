import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import RegisterForm from "./RegisterForm.jsx";

describe("RegisterForm", () => {
  it("validates name, email, and password matching backend rules", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    render(
      <MemoryRouter>
        <RegisterForm onSubmit={onSubmit} error={null} isSubmitting={false} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Name"), "A");
    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText("Name must be at least 2 characters")
    ).toBeInTheDocument();
    expect(screen.getByText("Valid email is required")).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters")
    ).toBeInTheDocument();
  });

  it("submits trimmed name, email, and password when valid", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    render(
      <MemoryRouter>
        <RegisterForm onSubmit={onSubmit} error={null} isSubmitting={false} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Name"), "  Aarav Sharma  ");
    await user.type(screen.getByLabelText("Email"), "aarav@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      password: "password123",
    });
  });

  it("displays server error and disables submit while pending", () => {
    render(
      <MemoryRouter>
        <RegisterForm
          onSubmit={jest.fn()}
          error="User already exists"
          isSubmitting={true}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("User already exists");
    expect(
      screen.getByRole("button", { name: /creating account/i })
    ).toBeDisabled();
  });
});
