import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import RoleBasedRoute from "./RoleBasedRoute";

import AppLayout from "../layouts/AppLayout";
import ApplicationJourneyLayout from "../layouts/ApplicationJourneyLayout";

import Login from "../pages/Login";
import FODashboard from "../pages/fo/Dashboard";
import OPSDashboard from "../pages/ops/Dashboard";
import NewApplication from "../pages/fo/NewApplication";
import KYCEligibility from "../pages/fo/KYCEligibility";
import BankDetails from "../pages/fo/BankDetails";
import Documents from "../pages/fo/Documents";
import FinalReview from "../pages/fo/FinalReview";

// ops pages

import ApplicationReview from "../pages/ops/ApplicationReview";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          {/* FO pages */}
          <Route element={<RoleBasedRoute allowedRole="FO" />}>
            <Route element={<AppLayout />}>
              <Route path="/fo/dashboard" element={<FODashboard />} />

              {/* The journey sidebar appears only inside application routes. */}
              <Route element={<ApplicationJourneyLayout />}>
                <Route
                  path="/fo/applications/new"
                  element={<NewApplication />}
                />

                <Route
                  path="/fo/applications/:applicationId/edit"
                  element={<NewApplication />}
                />

                <Route
                  path="/fo/applications/:applicationId/kyc"
                  element={<KYCEligibility />}
                />

                <Route
                  path="/fo/applications/:applicationId/bank-details"
                  element={<BankDetails />}
                />

                <Route
                  path="/fo/applications/:applicationId/documents"
                  element={<Documents />}
                />
                <Route
                  path="/fo/applications/:applicationId/final-review"
                  element={<FinalReview />}
                />
              </Route>
            </Route>
          </Route>

          {/* OPS pages */}
          <Route element={<RoleBasedRoute allowedRole="OPS" />}>
            <Route element={<AppLayout />}>
              <Route path="/ops/dashboard" element={<OPSDashboard />} />

              <Route
                path="/ops/applications/:applicationId"
                element={<ApplicationReview />}
              />
            </Route>
          </Route>
        </Route>

        <Route
          path="/unauthorized"
          element={<h2>You are not authorized to access this page.</h2>}
        />

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;