
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
  fetchOpsApplicationDetails,
  fetchOpsApplications,
  approveOpsApplication,
  sendBackOpsApplication,
  disburseOpsApplication,
  clearOpsMessages,
} from "../../features/ops/opsApplicationsSlice";

import "./ApplicationReview.css";

function ApplicationReview() {
  const { applicationId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    selectedApplication,
    detailsStatus,
    actionStatus,
    error,
    actionMessage,
  } = useSelector((state) => state.opsApplications);

  // Store the selected correction stage and OPS remarks.
  const [returnedStage, setReturnedStage] = useState(
    "CUSTOMER_AND_LOAN_DETAILS"
  );
  const [remarks, setRemarks] = useState("");
  const [showSendBackForm, setShowSendBackForm] = useState(false);
  const [formError, setFormError] = useState("");

  // Fetch the selected application's details when the page opens.
  useEffect(() => {
    dispatch(clearOpsMessages());
    dispatch(fetchOpsApplicationDetails(applicationId));
  }, [dispatch, applicationId]);

  // Refresh application details and dashboard list after an action.
  const refreshApplication = async () => {
    await dispatch(fetchOpsApplicationDetails(applicationId));
    dispatch(fetchOpsApplications());
  };

  // Approve only after reviewing the application.
  const handleApprove = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to approve this application?"
    );

    if (!confirmed) return;

    const result = await dispatch(
      approveOpsApplication(applicationId)
    );

    if (approveOpsApplication.fulfilled.match(result)) {
      await refreshApplication();
    }
  };

  // Send the application back with the selected correction stage.
  const handleSendBack = async () => {
    setFormError("");

    if (!remarks.trim()) {
      setFormError("Please enter the correction remarks.");
      return;
    }

    const result = await dispatch(
      sendBackOpsApplication({
        applicationId,
        returnedStage,
        remarks: remarks.trim(),
      })
    );

    if (sendBackOpsApplication.fulfilled.match(result)) {
      setShowSendBackForm(false);
      setRemarks("");
      await refreshApplication();
    }
  };

  // Mark an approved application as disbursed.
  const handleDisburse = async () => {
    const confirmed = window.confirm(
      "Confirm that this loan has been disbursed?"
    );

    if (!confirmed) return;

    const result = await dispatch(
      disburseOpsApplication(applicationId)
    );

    if (disburseOpsApplication.fulfilled.match(result)) {
      await refreshApplication();
    }
  };

  // Display dates safely.
  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleString();
  };

  // Reusable display for application information.
  const Detail = ({ label, value }) => (
    <div className="ops-detail-item">
      <span>{label}</span>
      <strong>{value ?? "—"}</strong>
    </div>
  );

  if (detailsStatus === "loading" || !selectedApplication) {
    return (
      <div className="ops-review-page">
        {detailsStatus === "failed" ? (
          <div className="ops-error">
            {typeof error === "string"
              ? error
              : "Unable to load application details."}
            <button
              onClick={() =>
                dispatch(fetchOpsApplicationDetails(applicationId))
              }
            >
              Try Again
            </button>
          </div>
        ) : (
          <p>Loading application details...</p>
        )}
      </div>
    );
  }

  const application = selectedApplication;
  const isSubmitted = application.status === "SUBMITTED";
  const isApproved = application.status === "APPROVED";
  const isDisbursed = application.status === "DISBURSED";

  return (
    <div className="ops-review-page">
      <div className="ops-review-header">
        <div>
          <button
            className="ops-back-button"
            onClick={() => navigate("/ops/dashboard")}
          >
            ← Back to Dashboard
          </button>

          <h1>Application Review</h1>
          <p>Application ID: #{application.applicationId}</p>
        </div>

        <span
          className={`ops-status status-${application.status.toLowerCase()}`}
        >
          {application.status.replaceAll("_", " ")}
        </span>
      </div>

      {/* Display success and error messages from Redux. */}
      {actionMessage && (
        <div className="ops-success">{actionMessage}</div>
      )}

      {error && (
        <div className="ops-error">
          {typeof error === "string"
            ? error
            : "The requested action could not be completed."}
        </div>
      )}

      {/* Customer information. */}
      <section className="ops-review-card">
        <h2>1. Customer Details</h2>
        <div className="ops-detail-grid">
          <Detail label="Customer Name" value={application.customerName} />
         <Detail label="Age" value={application.customerAge} />
          <Detail label="Mobile" value={application.mobile} />
          <Detail label="PAN" value={application.pan} />
          <Detail label="Address" value={application.address} />
        </div>
      </section>

      {/* Vehicle and loan information. */}
      <section className="ops-review-card">
        <h2>2. Vehicle & Loan Details</h2>
        <div className="ops-detail-grid">
          <Detail label="Vehicle Type" value={application.vehicleType} />
          <Detail label="Vehicle Price" value={application.vehiclePrice} />
          <Detail label="Loan Amount" value={application.loanAmount} />
          <Detail label="Down Payment" value={application.downPayment} />
          <Detail label="Tenure (Months)" value={application.tenureMonths} />
          <Detail label="Interest Rate" value={application.interestRate} />
          <Detail label="Monthly EMI" value={application.monthlyEmi} />
        </div>
      </section>

      {/* KYC and driving licence information. */}
      <section className="ops-review-card">
        <h2>3. KYC & Eligibility Details</h2>
        <div className="ops-detail-grid">
          <Detail label="Driving Licence Number" value={application.licenseNumber} />
          <Detail label="Date of Birth" value={application.dateOfBirth} />
          <Detail label="Licence Issue Date" value={application.issueDate} />
          <Detail label="Licence Expiry Date" value={application.expiryDate} />
        </div>
        <p className="ops-review-note">
          Please verify the actual uploaded KYC documents before approving.
        </p>
      </section>

      {/* Bank account information. */}
      <section className="ops-review-card">
        <h2>4. Bank Details & Mandate</h2>
        <div className="ops-detail-grid">
          <Detail label="Account Holder" value={application.accountHolderName} />
          <Detail label="Account Number" value={application.maskedAccountNumber} />
          <Detail label="IFSC Code" value={application.ifscCode} />
          <Detail label="Bank Name" value={application.bankName} />
          <Detail label="Mandate Status" value={application.mandateStatus} />
          <Detail label="Mandate Reference" value={application.mandateReference} />
          <Detail
            label="Mandate Verified At"
            value={formatDate(application.mandateVerifiedAt)}
          />
        </div>
      </section>

      {/* KFS and agreement status are checked by the backend before approval. */}
      <section className="ops-review-card">
        <h2>5. KFS & Agreement</h2>
        <p>
          The backend checks that both KFS and Agreement documents have
          GENERATED status before allowing approval.
        </p>
        <p className="ops-review-note">
          Actual document viewing is not connected to this page yet.
          We will connect the existing document API next.
        </p>
      </section>

      {/* OPS action area. */}
      <section className="ops-review-card">
        <h2>OPS Decision</h2>

        {isSubmitted && (
          <div className="ops-action-buttons">
            <button
              className="ops-approve-button"
              onClick={handleApprove}
              disabled={actionStatus === "loading"}
            >
              {actionStatus === "loading" ? "Please wait..." : "Approve Application"}
            </button>

            <button
              className="ops-sendback-button"
              onClick={() => {
                setFormError("");
                setShowSendBackForm(true);
              }}
              disabled={actionStatus === "loading"}
            >
              Send Back for Correction
            </button>
          </div>
        )}

        {showSendBackForm && isSubmitted && (
          <div className="ops-sendback-form">
            <h3>Send Back for Correction</h3>

            <label htmlFor="returnedStage">Select correction stage</label>
            <select
              id="returnedStage"
              value={returnedStage}
              onChange={(event) => setReturnedStage(event.target.value)}
            >
              <option value="CUSTOMER_AND_LOAN_DETAILS">
                Customer & Loan Details
              </option>
              <option value="KYC_AND_ELIGIBILITY">
                KYC & Eligibility
              </option>
              <option value="REVIEW_AND_CONSENT">
                Bank Details & Mandate
              </option>
              <option value="KFS_AND_AGREEMENT">
                KFS & Agreement
              </option>
            </select>

            <label htmlFor="opsRemarks">Correction remarks</label>
            <textarea
              id="opsRemarks"
              rows="4"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder="Explain what FO needs to correct..."
            />

            {formError && <p className="ops-error">{formError}</p>}

            <button
              className="ops-sendback-button"
              onClick={handleSendBack}
              disabled={actionStatus === "loading"}
            >
              {actionStatus === "loading" ? "Sending..." : "Confirm Send Back"}
            </button>

            <button
              className="ops-cancel-button"
              onClick={() => setShowSendBackForm(false)}
              disabled={actionStatus === "loading"}
            >
              Cancel
            </button>
          </div>
        )}

        {isApproved && (
          <div>
            <p>Application approved. You can now update its disbursement status.</p>
            <button
              className="ops-approve-button"
              onClick={handleDisburse}
              disabled={actionStatus === "loading"}
            >
              {actionStatus === "loading" ? "Please wait..." : "Mark as Disbursed"}
            </button>
          </div>
        )}

        {isDisbursed && (
          <p className="ops-success">
            This application has already been marked as disbursed.
          </p>
        )}

        {application.status === "SENT_BACK" && (
          <p>
            This application has been sent back to FO for correction.
          </p>
        )}
      </section>
    </div>
  );
}

export default ApplicationReview;
