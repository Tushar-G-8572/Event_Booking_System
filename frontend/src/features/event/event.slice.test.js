import { configureStore } from "@reduxjs/toolkit";
import { loggedOut } from "../auth/auth.slice.js";
import * as eventApi from "./api/event.api.js";
import eventReducer, {
  addSeatsThunk,
  createEventThunk,
  deleteEventThunk,
  fetchEvents,
  searchEventsThunk,
  updateEventThunk,
} from "./event.slice.js";

jest.mock("./api/event.api.js");

const createTestStore = () =>
  configureStore({
    reducer: { event: eventReducer },
  });

describe("event.slice", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fetches all events when no filters are active", async () => {
    const events = [{ _id: "e1", name: "Indie Night", eventCode: "EVT-101" }];
    eventApi.getEvents.mockResolvedValue({ events, pagination: { total: 1 } });

    const store = createTestStore();
    await store.dispatch(fetchEvents());

    expect(eventApi.getEvents).toHaveBeenCalledTimes(1);
    expect(store.getState().event.items).toEqual(events);
    expect(store.getState().event.listStatus).toBe("succeeded");
    expect(store.getState().event.listError).toBeNull();
  });

  it("calls searchEvents with only filled filter params", async () => {
    const events = [{ _id: "e2", name: "Tech Conf", eventCode: "EVT-102" }];
    eventApi.searchEvents.mockResolvedValue({ events, pagination: { total: 1 } });

    const store = createTestStore();
    await store.dispatch(
      searchEventsThunk({ name: "Tech", venue: "", category: "conference" })
    );

    expect(eventApi.searchEvents).toHaveBeenCalledWith({
      name: "Tech",
      category: "conference",
    });
    expect(store.getState().event.items).toEqual(events);
  });

  it("keeps listError separate from actionError on mutation failure", async () => {
    eventApi.getEvents.mockResolvedValue({
      events: [{ _id: "e1", name: "Existing" }],
      pagination: { total: 1 },
    });
    eventApi.createEvent.mockRejectedValue({
      response: { status: 409, data: { message: "Event code already exists" } },
    });

    const store = createTestStore();
    await store.dispatch(fetchEvents());
    await store.dispatch(createEventThunk({ eventCode: "EVT-101" }));

    expect(store.getState().event.listError).toBeNull();
    expect(store.getState().event.actionError).toBe("Event code already exists");
  });

  it("updates, adds seats, and deletes events in state", async () => {
    const store = createTestStore();
    eventApi.getEvents.mockResolvedValue({
      events: [
        { _id: "e1", name: "Show", totalSeats: 10, availableSeats: 5 },
      ],
      pagination: { total: 1 },
    });
    await store.dispatch(fetchEvents());

    eventApi.updateEvent.mockResolvedValue({
      event: { _id: "e1", name: "Show Updated", totalSeats: 10, availableSeats: 5 },
    });
    await store.dispatch(updateEventThunk({ id: "e1", payload: { name: "Show Updated" } }));
    expect(store.getState().event.items[0].name).toBe("Show Updated");

    eventApi.addSeatsToEvent.mockResolvedValue({
      event: { _id: "e1", name: "Show Updated", totalSeats: 20, availableSeats: 15 },
    });
    await store.dispatch(addSeatsThunk({ id: "e1", seats: 10 }));
    expect(store.getState().event.items[0].availableSeats).toBe(15);

    eventApi.deleteEvent.mockResolvedValue({ message: "Event deleted successfully" });
    await store.dispatch(deleteEventThunk("e1"));
    expect(store.getState().event.items).toEqual([]);
  });

  it("resets event state when loggedOut is dispatched", async () => {
    eventApi.getEvents.mockResolvedValue({
      events: [{ _id: "e1", name: "Show" }],
      pagination: { total: 1 },
    });
    const store = createTestStore();
    await store.dispatch(fetchEvents());

    store.dispatch(loggedOut());
    expect(store.getState().event.items).toEqual([]);
    expect(store.getState().event.listStatus).toBe("idle");
  });
});
