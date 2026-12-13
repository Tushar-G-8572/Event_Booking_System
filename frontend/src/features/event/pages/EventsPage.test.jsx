import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as authHook from "../../auth/hooks/useAuth.js";
import * as bookingHook from "../../booking/hooks/useBookings.js";
import * as eventHook from "../hooks/useEvents.js";
import EventsPage from "./EventsPage.jsx";

jest.mock("../../auth/hooks/useAuth.js");
jest.mock("../hooks/useEvents.js");
jest.mock("../../booking/hooks/useBookings.js");

describe("EventsPage", () => {
  const loadEvents = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    eventHook.default.mockReturnValue({
      events: [],
      activeFilters: {},
      listStatus: "succeeded",
      listError: null,
      actionStatus: "idle",
      actionError: null,
      loadEvents,
      createEvent: jest.fn(),
      updateEvent: jest.fn(),
      deleteEvent: jest.fn(),
      addSeats: jest.fn(),
      clearActionError: jest.fn(),
    });
    bookingHook.default.mockReturnValue({
      actionStatus: "idle",
      actionError: null,
      bookTickets: jest.fn(),
      clearBookingError: jest.fn(),
    });
  });

  it("loads upcoming events on mount and hides Add event from normal users", () => {
    authHook.default.mockReturnValue({ user: { id: "u1", role: "user" } });

    render(<EventsPage />);

    expect(loadEvents).toHaveBeenCalledWith({});
    expect(
      screen.queryByRole("button", { name: "Add event" })
    ).not.toBeInTheDocument();
  });

  it("shows Add event for admin and calls search when filters are applied", async () => {
    const user = userEvent.setup();
    authHook.default.mockReturnValue({ user: { id: "a1", role: "admin" } });

    render(<EventsPage />);

    expect(screen.getByRole("button", { name: "Add event" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Name"), "Jazz");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(loadEvents).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Jazz" })
    );
  });

  it("shows six events initially and reveals the next events on request", async () => {
    const user = userEvent.setup();
    const events = Array.from({ length: 7 }, (_, index) => ({
      _id: `event-${index + 1}`,
      name: `Event ${index + 1}`,
      eventCode: `EVT-${index + 1}`,
      venue: "Town Hall",
      category: "concert",
      dateTime: new Date(Date.now() + 86400000 * 5).toISOString(),
      ticketPrice: 1200,
      seatsAvailable: 42,
    }));
    authHook.default.mockReturnValue({ user: { id: "u1", role: "user" } });
    eventHook.default.mockReturnValue({
      events,
      activeFilters: {},
      listStatus: "succeeded",
      listError: null,
      actionStatus: "idle",
      actionError: null,
      loadEvents,
      createEvent: jest.fn(),
      updateEvent: jest.fn(),
      deleteEvent: jest.fn(),
      addSeats: jest.fn(),
      clearActionError: jest.fn(),
    });

    render(<EventsPage />);

    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);
    expect(screen.queryByRole("heading", { name: "Event 7" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Load more events" }));

    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(7);
    expect(screen.getByRole("heading", { name: "Event 7" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more events" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);

    await user.click(screen.getByRole("button", { name: "Load more events" }));
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);
  });
});
