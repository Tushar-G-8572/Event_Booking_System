import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getErrorMessage } from "../../shared/utils/getErrorMessage.js";
import { loggedOut } from "../auth/auth.slice.js";
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  getEvents,
  searchEvents,
  updateEvent,
} from "./api/event.api.js";

const normalizeDateBound = (value, isEnd) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const suffix = isEnd ? "T23:59:59.999" : "T00:00:00.000";
    const parsed = new Date(`${value}${suffix}`);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
  }
  return value;
};

export function cleanEventFilters(raw = {}) {
  const cleaned = {};
  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined || val === null) continue;
    const trimmed = String(val).trim();
    if (!trimmed) continue;
    if (key === "dateFrom") cleaned[key] = normalizeDateBound(trimmed, false);
    else if (key === "dateTo") cleaned[key] = normalizeDateBound(trimmed, true);
    else cleaned[key] = trimmed;
  }
  return cleaned;
}

export const fetchEvents = createAsyncThunk(
  "event/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      return await getEvents();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load events"));
    }
  }
);

export const searchEventsThunk = createAsyncThunk(
  "event/search",
  async (filters, { rejectWithValue }) => {
    try {
      const cleaned = cleanEventFilters(filters);
      return await searchEvents(cleaned);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to search events"));
    }
  }
);

export const createEventThunk = createAsyncThunk(
  "event/create",
  async (payload, { rejectWithValue }) => {
    try {
      const data = await createEvent(payload);
      return data.event;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create event"));
    }
  }
);

export const updateEventThunk = createAsyncThunk(
  "event/update",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const data = await updateEvent(id, payload);
      return data.event;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update event"));
    }
  }
);

export const deleteEventThunk = createAsyncThunk(
  "event/delete",
  async (id, { rejectWithValue }) => {
    try {
      await deleteEvent(id);
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete event"));
    }
  }
);

export const addSeatsThunk = createAsyncThunk(
  "event/addSeats",
  async ({ id, seats }, { rejectWithValue }) => {
    try {
      const data = await addSeatsToEvent(id, seats);
      return data.event;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to add seats"));
    }
  }
);

const initialState = {
  items: [],
  pagination: null,
  activeFilters: {},
  listStatus: "idle",
  listError: null,
  actionStatus: "idle",
  actionError: null,
};

const replaceEvent = (items, updated) =>
  items.map((item) => (item._id === updated._id ? updated : item));

const eventSlice = createSlice({
  name: "event",
  initialState,
  reducers: {
    clearEventActionError(state) {
      state.actionError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loggedOut, () => initialState)
      .addCase(fetchEvents.pending, (state) => {
        state.listStatus = "loading";
        state.listError = null;
        state.activeFilters = {};
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.listStatus = "succeeded";
        state.items = action.payload.events || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.listStatus = "failed";
        state.listError = action.payload;
      })
      .addCase(searchEventsThunk.pending, (state, action) => {
        state.listStatus = "loading";
        state.listError = null;
        state.activeFilters = cleanEventFilters(action.meta.arg);
      })
      .addCase(searchEventsThunk.fulfilled, (state, action) => {
        state.listStatus = "succeeded";
        state.items = action.payload.events || [];
        state.pagination = action.payload.pagination || null;
      })
      .addCase(searchEventsThunk.rejected, (state, action) => {
        state.listStatus = "failed";
        state.listError = action.payload;
      })
      .addCase(createEventThunk.pending, (state) => {
        state.actionStatus = "pending";
        state.actionError = null;
      })
      .addCase(createEventThunk.fulfilled, (state, action) => {
        state.actionStatus = "idle";
        state.items.push(action.payload);
      })
      .addCase(createEventThunk.rejected, (state, action) => {
        state.actionStatus = "idle";
        state.actionError = action.payload;
      })
      .addCase(updateEventThunk.pending, (state) => {
        state.actionStatus = "pending";
        state.actionError = null;
      })
      .addCase(updateEventThunk.fulfilled, (state, action) => {
        state.actionStatus = "idle";
        state.items = replaceEvent(state.items, action.payload);
      })
      .addCase(updateEventThunk.rejected, (state, action) => {
        state.actionStatus = "idle";
        state.actionError = action.payload;
      })
      .addCase(deleteEventThunk.pending, (state) => {
        state.actionStatus = "pending";
        state.actionError = null;
      })
      .addCase(deleteEventThunk.fulfilled, (state, action) => {
        state.actionStatus = "idle";
        state.items = state.items.filter((item) => item._id !== action.payload);
      })
      .addCase(deleteEventThunk.rejected, (state, action) => {
        state.actionStatus = "idle";
        state.actionError = action.payload;
      })
      .addCase(addSeatsThunk.pending, (state) => {
        state.actionStatus = "pending";
        state.actionError = null;
      })
      .addCase(addSeatsThunk.fulfilled, (state, action) => {
        state.actionStatus = "idle";
        state.items = replaceEvent(state.items, action.payload);
      })
      .addCase(addSeatsThunk.rejected, (state, action) => {
        state.actionStatus = "idle";
        state.actionError = action.payload;
      });
  },
});

export const { clearEventActionError } = eventSlice.actions;
export default eventSlice.reducer;
