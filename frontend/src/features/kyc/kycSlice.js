
import { createSlice } from "@reduxjs/toolkit";

import {
  uploadKycDocument,
  checkEligibility,
  fetchKycDocuments,
  fetchDrivingLicenseDetails,
} from "./kycThunks";

const initialState = {
  // Uploaded PAN/Aadhaar document details.
  kycDocuments: [],
  uploadStatus: "idle",
  uploadError: null,
  documentsFetchStatus: "idle",
  documentsFetchError: null,
  licenseDetails: null,
  licenseFetchStatus: "idle",

  // Driving licence eligibility result.
  eligibilityResult: null,
  eligibilityStatus: "idle",
  eligibilityError: null,
};

const kycSlice = createSlice({
  name: "kyc",
  initialState,

  reducers: {
    clearKycData: (state) => {
      state.kycDocuments = [];
      state.uploadStatus = "idle";
      state.uploadError = null;
      state.documentsFetchStatus = "idle";
      state.documentsFetchError = null;
      state.licenseDetails = null;
      state.licenseFetchStatus = "idle";

      state.eligibilityResult = null;
      state.eligibilityStatus = "idle";
      state.eligibilityError = null;
    },
    clearEligibilityResult: (state) => {
      state.eligibilityResult = null;
      state.eligibilityStatus = "idle";
      state.eligibilityError = null;
    },
  },

  extraReducers: (builder) => {
    builder
      // Document upload: API request started.
      .addCase(uploadKycDocument.pending, (state) => {
        state.uploadStatus = "loading";
        state.uploadError = null;
      })

      // Document upload: API request successful.
      .addCase(uploadKycDocument.fulfilled, (state, action) => {
        state.uploadStatus = "succeeded";

        // Replace the previous entry if the same document type is uploaded again.
        state.kycDocuments = [
          ...state.kycDocuments.filter(
            (doc) => doc.documentType !== action.payload.documentType
          ),
          action.payload,
        ];
      })

      // Document upload: API request failed.
      .addCase(uploadKycDocument.rejected, (state, action) => {
        state.uploadStatus = "failed";
        state.uploadError =
          action.payload ?? action.error.message ?? "Document upload failed.";
      })

      // Eligibility check: API request started.
      .addCase(checkEligibility.pending, (state) => {
        state.eligibilityStatus = "loading";
        state.eligibilityError = null;
        state.eligibilityResult = null;
      })

      // Eligibility check: API request successful.
      .addCase(checkEligibility.fulfilled, (state, action) => {
        state.eligibilityStatus = "succeeded";
        state.eligibilityResult = action.payload;
      })

      // Eligibility check: API request failed.
      .addCase(checkEligibility.rejected, (state, action) => {
        state.eligibilityStatus = "failed";
        state.eligibilityError =
          action.payload ?? action.error.message ?? "Eligibility check failed.";
      })
      // Fetch previously uploaded documents.
      .addCase(fetchKycDocuments.pending, (state) => {
        state.documentsFetchStatus = "loading";
        state.documentsFetchError = null;
      })

      .addCase(fetchKycDocuments.fulfilled, (state, action) => {
        state.documentsFetchStatus = "succeeded";
        state.kycDocuments = action.payload;
      })

      .addCase(fetchKycDocuments.rejected, (state, action) => {
        state.documentsFetchStatus = "failed";
        state.documentsFetchError =
          action.payload ?? action.error.message ?? "Unable to fetch documents.";
      })
      // Fetch saved Driving Licence details.
      .addCase(fetchDrivingLicenseDetails.pending, (state) => {
        state.licenseFetchStatus = "loading";
      })

      .addCase(fetchDrivingLicenseDetails.fulfilled, (state, action) => {
        state.licenseFetchStatus = "succeeded";
        state.licenseDetails = action.payload;
      })

      .addCase(fetchDrivingLicenseDetails.rejected, (state) => {
        state.licenseFetchStatus = "failed";
      })
  },
});

export const {
  clearKycData,
  clearEligibilityResult,
} = kycSlice.actions;

export default kycSlice.reducer;
