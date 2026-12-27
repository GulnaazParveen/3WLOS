
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { fetchMyApplications } from "../../features/applications/applicationsSlice";

import "./Dashboard.css";

// Convert backend stage names into readable labels
const stageLabels = {
  CUSTOMER_AND_LOAN_DETAILS: "Customer & Loan Details",
  KYC_AND_ELIGIBILITY: "KYC & Eligibility",
  BANK_DETAILS_AND_MANDATE: "Bank Details & Mandate",
  KFS_AND_AGREEMENT: "KFS & Agreement",
  FINAL_REVIEW_AND_DISBURSEMENT: "Final Review & Disbursement",
};

// Decide where Continue should take the FO
function getContinuePath(application) {
  const id = application.applicationId;

  switch (application.currentStage) {
    case "CUSTOMER_AND_LOAN_DETAILS":
      return `/fo/applications/${id}/edit`;

    case "KYC_AND_ELIGIBILITY":
      return `/fo/applications/${id}/kyc`;

    case "BANK_DETAILS_AND_MANDATE":
    case "REVIEW_AND_CONSENT":
    return `/fo/applications/${id}/bank-details`;

    case "KFS_AND_AGREEMENT":
      return `/fo/applications/${id}/documents`;

    case "REVIEW_AND_CONSENT":
      return `/fo/applications/${id}/review`;

    default:
      return null;
  }
}

function Dashboard() {
  const dispatch = useDispatch();

  const {
    myApplications,
    fetchStatus,
    fetchError,
  } = useSelector((state) => state.applications);

  // Fetch applications whenever the dashboard opens
  useEffect(() => {
    dispatch(fetchMyApplications());
  }, [dispatch]);

  return (
    <div className="fo-dashboard">

      <div className="dashboard-heading">
        <div>
          <h1>Loan Applications</h1>
          <p>Create and manage customer loan applications.</p>
        </div>

        <Link
          to="/fo/applications/new"
          className="create-application-button"
        >
          + Create New Application
        </Link>
      </div>

      <section className="applications-section">
        <h2>My Applications</h2>

        <div className="applications-table-wrapper">
          <table className="applications-table">

            <thead>
              <tr>
                <th>Application ID</th>
                <th>Customer</th>
                <th>Current Stage</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {/* Loading */}
              {fetchStatus === "loading" && (
                <tr>
                  <td colSpan="5" className="empty-table-message">
                    Loading applications...
                  </td>
                </tr>
              )}

              {/* Error */}
              {fetchStatus === "failed" && (
                <tr>
                  <td colSpan="5" className="empty-table-message">
                    {fetchError}
                    <button
                      onClick={() => dispatch(fetchMyApplications())}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              )}

              {/* No applications */}
              {fetchStatus === "succeeded" &&
                myApplications.length === 0 && (
                  <tr>
                    <td colSpan="5" className="empty-table-message">
                      No applications created yet.
                      <p>
                        Click "Create New Application" to get started.
                      </p>
                    </td>
                  </tr>
                )}

              {/* Application records */}
              {fetchStatus === "succeeded" &&
                myApplications.map((application) => {
                  const continuePath = getContinuePath(application);

                  return (
                    <tr key={application.applicationId}>
                      <td>
                        APP{String(application.applicationId).padStart(3, "0")}
                      </td>

                      <td>{application.customerName}</td>

                      <td>
                        {stageLabels[application.currentStage] ||
                          application.currentStage}
                      </td>

                      <td>{application.status}</td>

                      <td>
                        {continuePath ? (
                          <Link
                            to={continuePath}
                            className="continue-button"
                          >
                            Continue
                          </Link>
                        ) : (
                          <span>Stage not configured</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
