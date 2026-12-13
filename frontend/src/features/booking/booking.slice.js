import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { loggedOut } from "../auth/auth.slice.js";
import { getErrorMessage } from "../../shared/utils/getErrorMessage.js";
import { bookEventTickets, cancelBooking, getMyBookings } from "./api/booking.api.js";

export const fetchMyBookings = createAsyncThunk(
  "booking/fetchMine",
  async (_, { rejectWithValue }) => {
    try {
      return await getMyBookings();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load bookings"));
    }
  },
);

export const bookTicketsThunk = createAsyncThunk(
  "booking/book",
  async ({ eventId, tickets }, { rejectWithValue }) => {
    try {
      return await bookEventTickets(eventId, tickets);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to book tickets"));
    }
  },
);

export const cancelBookingThunk = createAsyncThunk(
  "booking/cancel",
  async (id, { rejectWithValue }) => {
    try {
      return await cancelBooking(id);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to cancel booking"));
    }
  },
);

const initialState = {
  items: [],
  listStatus: "idle",
  listError: null,
  actionStatus: "idle",
  actionError: null,
};

const bookingSlice = createSlice({
  name: "booking",
  initialState,
  reducers: {
    clearBookingError(state) {
      state.actionError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loggedOut, () => initialState)
      .addCase(fetchMyBookings.pending, (state) => {
        state.listStatus = "loading";
        state.listError = null;
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.listStatus = "succeeded";
        state.items = action.payload.bookings || [];
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        state.listStatus = "failed";
        state.listError = action.payload;
      })
      .addCase(bookTicketsThunk.pending, (state) => {
        state.actionStatus = "pending";
        state.actionError = null;
      })
      .addCase(bookTicketsThunk.fulfilled, (state) => {
        state.actionStatus = "idle";
      })
      .addCase(bookTicketsThunk.rejected, (state, action) => {
        state.actionStatus = "idle";
        state.actionError = action.payload;
      })
      .addCase(cancelBookingThunk.pending, (state) => {
        state.actionStatus = "pending";
        state.actionError = null;
      })
      .addCase(cancelBookingThunk.fulfilled, (state, action) => {
        state.actionStatus = "idle";
        state.items = state.items.map((booking) =>
          booking._id === action.payload.booking._id
            ? action.payload.booking
            : booking,
        );
      })
      .addCase(cancelBookingThunk.rejected, (state, action) => {
        state.actionStatus = "idle";
        state.actionError = action.payload;
      });
  },
});

export const { clearBookingError } = bookingSlice.actions;
export default bookingSlice.reducer;
