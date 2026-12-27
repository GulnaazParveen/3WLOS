import { createSlice } from "@reduxjs/toolkit";
import { loginUser, initializeAuth } from "./authThunks";

const initialState = {
  accessToken: null,
  user: null,
  isAuthenticated: false,
  isInitializing: true,         // FIX: true rakho, jab tak startup refresh khatam na ho
  initializationStarted: false, // FIX: thunk ki condition isse padhti hai
  status: "idle",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setCredentials: (state, action) => {
      state.accessToken = action.payload.accessToken;
      state.user = {
        userId: action.payload.userId,
        loginId: action.payload.loginId,
        role: action.payload.role,
      };
      state.isAuthenticated = true;
      state.status = "succeeded";
      state.error = null;
    },

    clearCredentials: (state) => {
      state.accessToken = null;
      state.user = null;
      state.isAuthenticated = false;
      state.status = "idle";
      state.error = null;
    },

    clearAuthError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // ================= initializeAuth (app start / reload) =================

      // Startup refresh shuru. status/error ko HAATH NAHI lagana,
      // warna login page ka button "Signing in..." dikhane lagega.
      .addCase(initializeAuth.pending, (state) => {
        state.initializationStarted = true; // StrictMode ka duplicate call rokta hai
      })

      // Cookie valid thi: user ko andar bhejo.
      .addCase(initializeAuth.fulfilled, (state, action) => {
        const data = action.payload;

        state.accessToken = data.accessToken;
        state.user = {
          userId: data.userId,
          loginId: data.loginId,
          role: data.role,
        };
        state.isAuthenticated = true;
        state.isInitializing = false;
        state.status = "succeeded";
      })

      // Cookie nahi thi ya expire: login page dikhao.
      // Yahan error set nahi kiya, warna login page par
      // "No active session" ka laal box dikhega.
      .addCase(initializeAuth.rejected, (state) => {
        state.isAuthenticated = false;
        state.isInitializing = false;
      })

      // ================= loginUser (Sign In button) =================

      // Login request shuru.
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })

      // Backend ne credentials accept kiye.
      .addCase(loginUser.fulfilled, (state, action) => {
        const data = action.payload;

        state.accessToken = data.accessToken;
        state.user = {
          userId: data.userId,
          loginId: data.loginId,
          role: data.role,
        };
        state.isAuthenticated = true;
        state.isInitializing = false; // login ho gaya, startup check ki zaroorat nahi
        state.status = "succeeded";
        state.error = null;
      })

      // Backend ne login reject kiya.
      .addCase(loginUser.rejected, (state, action) => {
        state.accessToken = null;
        state.user = null;
        state.isAuthenticated = false;
        state.status = "failed";
        state.error = action.payload || "Unable to login.";
      });
  },
});

export const { setCredentials, clearCredentials, clearAuthError } =
  authSlice.actions;

export default authSlice.reducer;