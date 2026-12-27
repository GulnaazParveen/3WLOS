
import { createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";
import { fetchCsrfToken } from "../../services/csrfService";

// Restore the login session when the React application starts or the browser reloads.
export const initializeAuth = createAsyncThunk(
  "auth/initialize",
  async (_, { rejectWithValue }) => {
    try {
      await fetchCsrfToken();

      // The browser automatically sends the HttpOnly refresh-token cookie.
      const response = await api.post("/api/auth/refresh");

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "No active session"
      );
    }
  },
  {
    // Prevent duplicate initialization, including React Strict Mode's extra effect.
    condition: (_, { getState }) =>
      !getState().auth.initializationStarted,
  }
);

// Authenticate the user using login ID and password.
export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      await fetchCsrfToken();

      const response = await api.post("/api/auth/login", credentials);
      return response.data;
    } catch (error) {
      if (!error.response) {
        return rejectWithValue("Unable to connect to the server.");
      }

      if (error.response.status === 401) {
        return rejectWithValue("Invalid login ID or password.");
      }

      return rejectWithValue(
        error.response.data?.message || "Login failed. Please try again."
      );
    }
  }
);

// Revoke the refresh-token session on the backend.
export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await fetchCsrfToken();
      await api.post("/api/auth/logout");
      return true;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Logout failed. Please try again."
      );
    }
  }
);

