import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookTicketsDialog from "./BookTicketsDialog.jsx";

const sampleEvent = {
  _id: "e1",
  name: "Indie Acoustic Night",
  dateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 1500,
  seatsAvailable: 4,
};

describe("BookTicketsDialog", () => {
  it("rejects 0, 1.5, and more than seats left", async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();

    render(
      <BookTicketsDialog
        isOpen={true}
        event={sampleEvent}
        onClose={jest.fn()}
        onConfirm={onConfirm}
        error={null}
        isSubmitting={false}
      />
    );

    const input = screen.getByLabelText("Tickets");
    const submitBtn = screen.getByRole("button", { name: "Book tickets" });

    await user.clear(input);
    await user.type(input, "0");
    await user.click(submitBtn);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByText(/whole number between 1 and 4/i)
    ).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "1.5");
    await user.click(submitBtn);
    expect(onConfirm).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "5");
    await user.click(submitBtn);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("updates total price preview and submits valid ticket count", async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();

    render(
      <BookTicketsDialog
        isOpen={true}
        event={sampleEvent}
        onClose={jest.fn()}
        onConfirm={onConfirm}
        error={null}
        isSubmitting={false}
      />
    );

    const input = screen.getByLabelText("Tickets");
    await user.clear(input);
    await user.type(input, "3");

    expect(screen.getByText("₹4,500")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Book tickets" }));
    expect(onConfirm).toHaveBeenCalledWith(3);
  });
});
