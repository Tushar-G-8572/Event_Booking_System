import { configureStore } from "@reduxjs/toolkit";
import { loggedOut } from "../auth/auth.slice.js";
import * as bookingApi from "./api/booking.api.js";
import bookingReducer, {
  bookTicketsThunk,
  cancelBookingThunk,
  fetchMyBookings,
} from "./booking.slice.js";

jest.mock("./api/booking.api.js");

const createTestStore = () =>
  configureStore({
    reducer: { booking: bookingReducer },
  });

describe("booking.slice", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fetches user bookings", async () => {
    const bookings = [{ _id: "b1", tickets: 2, totalPrice: 2400, status: "confirmed" }];
    bookingApi.getMyBookings.mockResolvedValue({ bookings });

    const store = createTestStore();
    await store.dispatch(fetchMyBookings());

    expect(store.getState().booking.items).toEqual(bookings);
    expect(store.getState().booking.listStatus).toBe("succeeded");
  });

  it("updates booking status to cancelled after cancelBookingThunk", async () => {
    bookingApi.getMyBookings.mockResolvedValue({
      bookings: [{ _id: "b1", tickets: 2, totalPrice: 2400, status: "confirmed" }],
    });
    bookingApi.cancelBooking.mockResolvedValue({
      booking: { _id: "b1", tickets: 2, totalPrice: 2400, status: "cancelled" },
    });

    const store = createTestStore();
    await store.dispatch(fetchMyBookings());
    await store.dispatch(cancelBookingThunk("b1"));

    expect(store.getState().booking.items[0].status).toBe("cancelled");
  });

  it("stores actionError when booking fails", async () => {
    bookingApi.bookEventTickets.mockRejectedValue({
      response: { status: 409, data: { message: "Not enough seats available" } },
    });

    const store = createTestStore();
    await store.dispatch(bookTicketsThunk({ eventId: "e1", tickets: 5 }));

    expect(store.getState().booking.actionError).toBe(
      "Not enough seats available"
    );
  });

  it("resets booking state on loggedOut", async () => {
    bookingApi.getMyBookings.mockResolvedValue({
      bookings: [{ _id: "b1", status: "confirmed" }],
    });
    const store = createTestStore();
    await store.dispatch(fetchMyBookings());

    store.dispatch(loggedOut());
    expect(store.getState().booking.items).toEqual([]);
    expect(store.getState().booking.listStatus).toBe("idle");
  });
});
