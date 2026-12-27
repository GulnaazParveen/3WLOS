
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../services/api";
import "./FinalReview.css";

function formatStatus(status) {
  return (status || "UNKNOWN")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusMessage(status) {
  switch (status) {
    case "SUBMITTED":
      return "Your application has been submitted successfully and is waiting for Operations review.";

    case "APPROVED":
      return "Your loan application has been approved. Disbursement is being processed.";

    case "REJECTED":
      return "Your application has been rejected by Operations.";

    case "DISBURSED":
      return "Congratulations! Your loan amount has been disbursed.";

    default:
      return "Your application is being processed. Please check again later.";
  }
}

function FinalReview() {
  const { applicationId } = useParams();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchApplicationStatus = useCallback(async () => {
    try {
      setError("");

      const response = await api.get(
        "/api/v1/applications/my-applications"
      );

      const applications = Array.isArray(response.data)
        ? response.data
        : [];

      const currentApplication = applications.find(
        (item) =>
          String(item.applicationId) === String(applicationId)
      );

      if (!currentApplication) {
        setApplication(null);
        setError("Application not found in your applications.");
        return;
      }

      setApplication(currentApplication);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to fetch application status. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [applicationId]);

  useEffect(() => {
    fetchApplicationStatus();
  }, [fetchApplicationStatus]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchApplicationStatus();
  };

  if (loading) {
    return (
      <div className="final-review-page">
        <p>Loading application status...</p>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="final-review-page">
        <div className="final-review-error">
          {error || "Application details are unavailable."}
        </div>

        <button
          type="button"
          className="final-refresh-button"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "Retry"}
        </button>
      </div>
    );
  }

  const status = application.status || "UNKNOWN";

  const statusClass = ["SUBMITTED", "APPROVED", "REJECTED", "DISBURSED"]
    .includes(status)
    ? status.toLowerCase()
    : "pending";

  return (
    <div className="final-review-page">

      <div className="final-review-heading">
        <h1>Final Review & Disbursement</h1>
        <p>Application Reference: {application.applicationId}</p>
      </div>

      {error && (
        <div className="final-review-error">
          {error}
        </div>
      )}

      <div className="final-review-card">

        <div className="final-review-status-header">
          <div>
            <span className="final-review-label">
              APPLICATION STATUS
            </span>

            <h2>{formatStatus(status)}</h2>
          </div>

          <span className={`final-status-badge ${statusClass}`}>
            {formatStatus(status)}
          </span>
        </div>

        <div className="final-review-message">
          <h3>
            {status === "SUBMITTED"
              ? "Application submitted successfully"
              : status === "APPROVED"
                ? "Application approved"
                : status === "REJECTED"
                  ? "Application rejected"
                  : status === "DISBURSED"
                    ? "Loan disbursed successfully"
                    : "Application processing"}
          </h3>

          <p>{getStatusMessage(status)}</p>
        </div>

        <div className="final-review-details">

          <div>
            <span>Customer Name</span>
            <strong>{application.customerName}</strong>
          </div>

          <div>
            <span>Application ID</span>
            <strong>{application.applicationId}</strong>
          </div>

          <div>
            <span>Application Status</span>
            <strong>{formatStatus(status)}</strong>
          </div>

        </div>

        <div className="final-review-footer">
          <button
            type="button"
            className="final-refresh-button"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh Status"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default FinalReview;
