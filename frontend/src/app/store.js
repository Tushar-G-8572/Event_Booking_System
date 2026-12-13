import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/auth.slice.js";
import eventReducer from "../features/event/event.slice.js";
import bookingReducer from "../features/booking/booking.slice.js";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    event: eventReducer,
    booking: bookingReducer,
  },
});
