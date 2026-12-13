import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dialog from "./Dialog.jsx";

describe("Dialog", () => {
  it("renders title and children when open and closes on Esc", () => {
    const onClose = jest.fn();

    render(
      <Dialog isOpen={true} onClose={onClose} title="Book tickets">
        <p>Dialog body</p>
      </Dialog>
    );

    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Book tickets")).toBeInTheDocument();
    expect(screen.getByText("Dialog body")).toBeInTheDocument();

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when close button is clicked", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();

    render(
      <Dialog isOpen={true} onClose={onClose} title="Add event">
        <p>Form</p>
      </Dialog>
    );

    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", () => {
    const onClose = jest.fn();

    render(
      <Dialog isOpen={true} onClose={onClose} title="Keyboard dialog">
        <p>Form</p>
      </Dialog>
    );

    fireEvent.keyDown(screen.getByRole("dialog", { hidden: true }), {
      key: "Escape",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
