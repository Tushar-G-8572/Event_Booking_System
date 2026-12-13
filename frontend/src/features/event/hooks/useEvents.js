import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addSeatsThunk,
  cleanEventFilters,
  clearEventActionError,
  createEventThunk,
  deleteEventThunk,
  fetchEvents,
  searchEventsThunk,
  updateEventThunk,
} from "../event.slice.js";

export default function useEvents() {
  const dispatch = useDispatch();
  const {
    items,
    pagination,
    activeFilters,
    listStatus,
    listError,
    actionStatus,
    actionError,
  } = useSelector((state) => state.event);

  const loadEvents = useCallback(
    (filters = {}) => {
      const cleaned = cleanEventFilters(filters);
      if (Object.keys(cleaned).length === 0) {
        return dispatch(fetchEvents());
      }
      return dispatch(searchEventsThunk(cleaned));
    },
    [dispatch]
  );

  const createEvent = useCallback(
    (payload) => dispatch(createEventThunk(payload)),
    [dispatch]
  );

  const updateEvent = useCallback(
    (id, payload) => dispatch(updateEventThunk({ id, payload })),
    [dispatch]
  );

  const deleteEvent = useCallback(
    (id) => dispatch(deleteEventThunk(id)),
    [dispatch]
  );

  const addSeats = useCallback(
    (id, seats) => dispatch(addSeatsThunk({ id, seats })),
    [dispatch]
  );

  const clearActionError = useCallback(
    () => dispatch(clearEventActionError()),
    [dispatch]
  );

  return {
    events: items,
    pagination,
    activeFilters,
    listStatus,
    listError,
    actionStatus,
    actionError,
    loadEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    addSeats,
    clearActionError,
  };
}
