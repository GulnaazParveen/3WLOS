
import { configureStore } from "@reduxjs/toolkit";
import authReducer, {
  setCredentials,
  clearCredentials,
} from "../features/auth/authSlice";
import { configureApi } from "../services/api";

import applicationsReducer from "../features/applications/applicationsSlice";
import kycReducer from "../features/kyc/kycSlice";
import opsApplicationsReducer from "../features/ops/opsApplicationsSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    applications: applicationsReducer,
    kyc: kycReducer,
    opsApplications: opsApplicationsReducer,
  },
});

// Connect the API client to Redux without creating a circular import.
configureApi({
  getAccessToken: () => store.getState().auth.accessToken,

  onRefreshSuccess: (data) => {
    store.dispatch(setCredentials(data));
  },

  onRefreshFailure: () => {
    store.dispatch(clearCredentials());
  },
});

export default store;
