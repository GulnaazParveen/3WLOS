
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../services/api";

// Fetch all applications for the OPS dashboard.
export const fetchOpsApplications = createAsyncThunk(
  "opsApplications/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/api/v1/ops/applications");

      // Support either a direct array or a Spring Page-style response.
      return Array.isArray(response.data)
        ? response.data
        : response.data?.content ?? [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to load applications."
      );
    }
  }
);

// Fetch one application's complete details for OPS review.
export const fetchOpsApplicationDetails = createAsyncThunk(
  "opsApplications/fetchDetails",
  async (applicationId, { rejectWithValue }) => {
    try {
      const response = await api.get(
        `/api/v1/ops/applications/${applicationId}`
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to load application details."
      );
    }
  }
);

// Send an application back to FO with a correction reason and stage.
export const sendBackOpsApplication = createAsyncThunk(
  "opsApplications/sendBack",
  async ({ applicationId, returnedStage, remarks }, { rejectWithValue }) => {
    try {
      const response = await api.post(
        `/api/v1/ops/applications/${applicationId}/send-back`,
        { returnedStage, remarks }
      );
      return { applicationId, message: response.data };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to send application back."
      );
    }
  }
);

// Approve an application after OPS review.
export const approveOpsApplication = createAsyncThunk(
  "opsApplications/approve",
  async (applicationId, { rejectWithValue }) => {
    try {
      const response = await api.post(
        `/api/v1/ops/applications/${applicationId}/approve`
      );
      return { applicationId, message: response.data };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to approve application."
      );
    }
  }
);

// Mark an already-approved application as disbursed.
export const disburseOpsApplication = createAsyncThunk(
  "opsApplications/disburse",
  async (applicationId, { rejectWithValue }) => {
    try {
      const response = await api.post(
        `/api/v1/ops/applications/${applicationId}/disburse`
      );
      return { applicationId, message: response.data };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to mark application as disbursed."
      );
    }
  }
);

const initialState = {
  applications: [],
  selectedApplication: null,
  listStatus: "idle",
  detailsStatus: "idle",
  actionStatus: "idle",
  error: null,
  actionMessage: null,
};

const opsApplicationsSlice = createSlice({
  name: "opsApplications",
  initialState,

  reducers: {
    // Clear old details when leaving an application review page.
    clearSelectedApplication: (state) => {
      state.selectedApplication = null;
      state.detailsStatus = "idle";
    },

    // Clear messages before starting another action.
    clearOpsMessages: (state) => {
      state.error = null;
      state.actionMessage = null;
      state.actionStatus = "idle";
    },
  },

  extraReducers: (builder) => {
    builder
      // Dashboard list request.
      .addCase(fetchOpsApplications.pending, (state) => {
        state.listStatus = "loading";
        state.error = null;
      })
      .addCase(fetchOpsApplications.fulfilled, (state, action) => {
        state.listStatus = "succeeded";
        state.applications = action.payload;
      })
      .addCase(fetchOpsApplications.rejected, (state, action) => {
        state.listStatus = "failed";
        state.error = action.payload || "Unable to load applications.";
      })

      // Application details request.
      .addCase(fetchOpsApplicationDetails.pending, (state) => {
        state.detailsStatus = "loading";
        state.selectedApplication = null;
        state.error = null;
      })
      .addCase(fetchOpsApplicationDetails.fulfilled, (state, action) => {
        state.detailsStatus = "succeeded";
        state.selectedApplication = action.payload;
      })
      .addCase(fetchOpsApplicationDetails.rejected, (state, action) => {
        state.detailsStatus = "failed";
        state.error = action.payload || "Unable to load application details.";
      })

      // Send-back request.
      .addCase(sendBackOpsApplication.pending, (state) => {
        state.actionStatus = "loading";
        state.error = null;
        state.actionMessage = null;
      })
      .addCase(sendBackOpsApplication.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        state.actionMessage = "Application sent back for correction.";
        const item = state.applications.find(
          (app) => app.applicationId === action.payload.applicationId
        );
        if (item) item.status = "SENT_BACK";
      })
      .addCase(sendBackOpsApplication.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.error = action.payload || "Unable to send application back.";
      })

      // Approval request.
      .addCase(approveOpsApplication.pending, (state) => {
        state.actionStatus = "loading";
        state.error = null;
        state.actionMessage = null;
      })
      .addCase(approveOpsApplication.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        state.actionMessage = "Application approved successfully.";
        const item = state.applications.find(
          (app) => app.applicationId === action.payload.applicationId
        );
        if (item) item.status = "APPROVED";
      })
      .addCase(approveOpsApplication.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.error = action.payload || "Unable to approve application.";
      })

      // Disbursement request.
      .addCase(disburseOpsApplication.pending, (state) => {
        state.actionStatus = "loading";
        state.error = null;
        state.actionMessage = null;
      })
      .addCase(disburseOpsApplication.fulfilled, (state, action) => {
        state.actionStatus = "succeeded";
        state.actionMessage = "Application marked as disbursed.";
        const item = state.applications.find(
          (app) => app.applicationId === action.payload.applicationId
        );
        if (item) item.status = "DISBURSED";
      })
      .addCase(disburseOpsApplication.rejected, (state, action) => {
        state.actionStatus = "failed";
        state.error = action.payload || "Unable to mark as disbursed.";
      });
  },
});

export const { clearSelectedApplication, clearOpsMessages } =
  opsApplicationsSlice.actions;

export default opsApplicationsSlice.reducer;
