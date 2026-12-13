import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  bookTicketsThunk,
  cancelBookingThunk,
  clearBookingError,
  fetchMyBookings,
} from "../booking.slice.js";

export default function useBookings() {
  const dispatch = useDispatch();
  const { items, listStatus, listError, actionStatus, actionError } = useSelector(
    (state) => state.booking,
  );
  const loadBookings = useCallback(
    () => dispatch(fetchMyBookings()),
    [dispatch],
  );
  const bookTickets = useCallback(
    (eventId, tickets) =>
      dispatch(bookTicketsThunk({ eventId, tickets })),
    [dispatch],
  );
  const cancelBooking = useCallback(
    (id) => dispatch(cancelBookingThunk(id)),
    [dispatch],
  );
  const clearError = useCallback(
    () => dispatch(clearBookingError()),
    [dispatch],
  );
  return {
    bookings: items,
    listStatus,
    listError,
    actionStatus,
    actionError,
    loadBookings,
    bookTickets,
    cancelBooking,
    clearBookingError: clearError,
  };
}
