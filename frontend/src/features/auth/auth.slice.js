import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getErrorMessage } from "../../shared/utils/getErrorMessage.js";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "./api/auth.api.js";

export const hydrateAuth = createAsyncThunk(
  "auth/hydrate",
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchCurrentUser();
      return data.user;
    } catch (error) {
      return rejectWithValue({
        message: getErrorMessage(error, "Unable to restore session"),
        status: error?.response?.status ?? null,
      });
    }
  }
);

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await loginUser(credentials);
      if (data.token && typeof window !== "undefined") {
        window.localStorage.setItem("token", data.token);
      }
      return data.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Unable to log in"));
    }
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async (details, { rejectWithValue }) => {
    try {
      const data = await registerUser(details);
      if (data.token && typeof window !== "undefined") {
        window.localStorage.setItem("token", data.token);
      }
      return data.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Unable to create account"));
    }
  }
);

export const logout = createAsyncThunk("auth/logout", async () => {
  await logoutUser();
  if (typeof window !== "undefined") window.localStorage.removeItem("token");
});

const initialState = {
  user: null,
  token: typeof window !== "undefined" ? window.localStorage.getItem("token") : null,
  status: "checking",
  error: null,
  isSubmitting: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loggedOut(state) {
      state.user = null;
      state.token = null;
      state.status = "guest";
      state.error = null;
      state.isSubmitting = false;
      if (typeof window !== "undefined") window.localStorage.removeItem("token");
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateAuth.pending, (state) => {
        state.status = "checking";
      })
      .addCase(hydrateAuth.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(hydrateAuth.rejected, (state, action) => {
        const statusCode = action.payload?.status;
        if (statusCode === 401) {
          state.user = null;
          state.token = null;
          state.status = "guest";
          state.error = null;
          if (typeof window !== "undefined") window.localStorage.removeItem("token");
          return;
        }
        state.user = null;
        state.token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("token")
            : state.token;
        state.status = "recovery";
        state.error =
          action.payload?.message || "Unable to restore session";
      })
      .addCase(login.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.user = action.payload;
        state.token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("token")
            : null;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isSubmitting = false;
        state.user = null;
        state.token = null;
        state.status = "guest";
        state.error = action.payload;
        if (typeof window !== "undefined") window.localStorage.removeItem("token");
      })
      .addCase(register.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.user = action.payload;
        state.token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("token")
            : null;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.isSubmitting = false;
        state.user = null;
        state.token = null;
        state.status = "guest";
        state.error = action.payload;
        if (typeof window !== "undefined") window.localStorage.removeItem("token");
      })
      .addCase(logout.pending, (state) => {
        state.isSubmitting = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isSubmitting = false;
        state.user = null;
        state.token = null;
        state.status = "guest";
        state.error = null;
        if (typeof window !== "undefined") window.localStorage.removeItem("token");
      })
      .addCase(logout.rejected, (state) => {
        state.isSubmitting = false;
        state.user = null;
        state.token = null;
        state.status = "guest";
        state.error = null;
        if (typeof window !== "undefined") window.localStorage.removeItem("token");
      });
  },
});

export const { loggedOut, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
