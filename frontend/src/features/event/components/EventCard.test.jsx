import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventCard from "./EventCard.jsx";

const futureDate = new Date(Date.now() + 86400000 * 5).toISOString();
const pastDate = new Date(Date.now() - 86400000).toISOString();

const baseEvent = {
  _id: "e1",
  eventCode: "EVT-101",
  name: "Indie Acoustic Night",
  venue: "Town Hall",
  category: "concert",
  dateTime: futureDate,
  ticketPrice: 1200,
  totalSeats: 100,
  seatsAvailable: 42,
};

describe("EventCard", () => {
  it("renders enabled Book tickets button for upcoming available event and hides admin controls for normal users", async () => {
    const user = userEvent.setup();
    const onBook = jest.fn();

    render(<EventCard event={baseEvent} isAdmin={false} onBook={onBook} />);

    expect(screen.getByText("Indie Acoustic Night")).toBeInTheDocument();
    expect(screen.getByText("EVT-101")).toBeInTheDocument();
    expect(screen.getByText("42 seats left")).toBeInTheDocument();

    const bookBtn = screen.getByRole("button", { name: "Book tickets" });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);

    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add seats" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Delete" })
    ).not.toBeInTheDocument();
  });

  it("disables button with Sold out when seatsAvailable is 0", () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        isAdmin={false}
        onBook={jest.fn()}
      />
    );

    const btn = screen.getByRole("button", { name: "Sold out" });
    expect(btn).toBeDisabled();
  });

  it("disables button with Started when start time has passed", () => {
    render(
      <EventCard
        event={{ ...baseEvent, dateTime: pastDate }}
        isAdmin={false}
        onBook={jest.fn()}
      />
    );

    const btn = screen.getByRole("button", { name: "Started" });
    expect(btn).toBeDisabled();
  });

  it("renders admin controls only when isAdmin is true", () => {
    render(
      <EventCard
        event={baseEvent}
        isAdmin={true}
        onBook={jest.fn()}
        onEdit={jest.fn()}
        onAddSeats={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add seats" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });
});
