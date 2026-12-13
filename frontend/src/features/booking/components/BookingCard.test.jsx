import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookingCard from "./BookingCard.jsx";

const futureDate = new Date(Date.now() + 86400000 * 3).toISOString();
const pastDate = new Date(Date.now() - 86400000).toISOString();

describe("BookingCard", () => {
  it("shows Cancel booking only for confirmed future events and uses stored totalPrice", async () => {
    const user = userEvent.setup();
    const onCancel = jest.fn();

    const booking = {
      _id: "b1",
      tickets: 2,
      totalPrice: 2400,
      bookedAt: "2026-05-12T10:00:00.000Z",
      status: "confirmed",
      event: {
        _id: "e1",
        name: "Indie Acoustic Night",
        dateTime: futureDate,
        ticketPrice: 9999,
      },
    };

    render(<BookingCard booking={booking} onCancel={onCancel} />);

    expect(screen.getByText("Indie Acoustic Night")).toBeInTheDocument();
    expect(screen.getByText("₹2,400")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();

    const cancelBtn = screen.getByRole("button", { name: "Cancel booking" });
    await user.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it("hides Cancel booking for cancelled bookings", () => {
    render(
      <BookingCard
        booking={{
          _id: "b2",
          tickets: 1,
          totalPrice: 1200,
          bookedAt: "2026-05-10T10:00:00.000Z",
          status: "cancelled",
          event: { name: "Design Summit", dateTime: futureDate },
        }}
        onCancel={jest.fn()}
      />
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel booking" })
    ).not.toBeInTheDocument();
  });

  it("hides Cancel booking for past events and does not crash when event is missing", () => {
    const { rerender } = render(
      <BookingCard
        booking={{
          _id: "b3",
          tickets: 3,
          totalPrice: 2700,
          bookedAt: "2026-05-05T10:00:00.000Z",
          status: "confirmed",
          event: { name: "City Finals", dateTime: pastDate },
        }}
        onCancel={jest.fn()}
      />
    );

    expect(screen.getByText("Past event")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel booking" })
    ).not.toBeInTheDocument();

    rerender(
      <BookingCard
        booking={{
          _id: "b4",
          tickets: 1,
          totalPrice: 500,
          bookedAt: "2026-05-05T10:00:00.000Z",
          status: "confirmed",
          event: null,
        }}
        onCancel={jest.fn()}
      />
    );

    expect(screen.getByText("Event unavailable")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel booking" })
    ).not.toBeInTheDocument();
  });
});
