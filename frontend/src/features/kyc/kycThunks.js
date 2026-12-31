
import { createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

// Module 2: Upload PAN or Aadhaar document.
export const uploadKycDocument = createAsyncThunk(
  "kyc/uploadKycDocument",
  async ({ applicationId, documentType, file }, { rejectWithValue }) => {
    try {
      const formData = new FormData();

      // These names must match the backend @RequestParam names.
      formData.append("type", documentType);
      formData.append("file", file);

      const response = await api.post(
        `/api/v1/applications/${applicationId}/kyc/documents`,
        formData
      );

      return {
        documentType,
        fileName: file.name,
        message: response.data,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to upload KYC document. Please try again."
      );
    }
  }
);

// Module 2: Check customer eligibility using driving licence details.
export const checkEligibility = createAsyncThunk(
  "kyc/checkEligibility",
  async ({ applicationId, licenseDetails }, { rejectWithValue }) => {
    try {
      const response = await api.post(
        `/api/v1/applications/${applicationId}/kyc/check-eligibility`,
        licenseDetails
      );

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.response?.data ||
          "Unable to check eligibility. Please try again."
      );
    }
  }
);

export const fetchKycDocuments = createAsyncThunk(
  "kyc/fetchDocuments",
  async (applicationId, { rejectWithValue }) => {
    try {
      const response = await api.get(
        `/api/v1/applications/${applicationId}/documents`
      );

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Unable to fetch KYC documents"
      );
    }
  }
);

// Fetch previously saved Driving Licence details.
export const fetchDrivingLicenseDetails = createAsyncThunk(
  "kyc/fetchDrivingLicenseDetails",
  async (applicationId, { rejectWithValue }) => {
    try {
      const response = await api.get(
        `/api/v1/applications/${applicationId}/kyc/license-details`
      );

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          "Unable to fetch Driving Licence details"
      );
    }
  }
);
