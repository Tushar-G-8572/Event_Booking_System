import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventFormDialog from "./EventFormDialog.jsx";

describe("EventFormDialog", () => {
  it("keeps form open and shows duplicate event code error from server", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockResolvedValue({ rejected: true });

    const { rerender } = render(
      <EventFormDialog
        isOpen={true}
        onClose={jest.fn()}
        onSubmit={onSubmit}
        error={null}
        isSubmitting={false}
      />
    );

    await user.type(screen.getByLabelText("Event code"), "EVT-101");
    await user.type(screen.getByLabelText("Name"), "Indie Night");
    await user.type(screen.getByLabelText("Venue"), "Town Hall");
    await user.selectOptions(screen.getByLabelText("Category"), "concert");
    await user.type(
      screen.getByLabelText("Date and time"),
      "2026-08-15T19:30"
    );
    await user.type(screen.getByLabelText("Ticket price (₹)"), "1200");
    await user.type(screen.getByLabelText("Total seats"), "100");
    await user.click(screen.getByRole("button", { name: "Add event" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: "EVT-101",
        name: "Indie Night",
        venue: "Town Hall",
        category: "concert",
        ticketPrice: 1200,
        seatsAvailable: 100,
      })
    );

    rerender(
      <EventFormDialog
        isOpen={true}
        onClose={jest.fn()}
        onSubmit={onSubmit}
        error="Event code already exists"
        isSubmitting={false}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Event code already exists"
    );
    expect(screen.getByLabelText("Event code")).toHaveValue("EVT-101");
  });

  it("does not render or send seats when editing an existing event", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn().mockResolvedValue({});
    const initialEvent = {
      _id: "e1",
      eventCode: "EVT-101",
      name: "Indie Night",
      venue: "Town Hall",
      category: "concert",
      dateTime: "2026-08-15T14:00:00.000Z",
      ticketPrice: 1200,
      totalSeats: 100,
      seatsAvailable: 80,
    };

    render(
      <EventFormDialog
        isOpen={true}
        onClose={jest.fn()}
        onSubmit={onSubmit}
        initialEvent={initialEvent}
        error={null}
        isSubmitting={false}
      />
    );

    expect(screen.queryByLabelText("Total seats")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty("totalSeats");
  });
});
