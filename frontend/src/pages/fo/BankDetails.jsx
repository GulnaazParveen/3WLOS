import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./BankDetails.css";

const INITIAL_FORM = {
  accountHolderName: "",
  accountNumber: "",
  ifscCode: "",
  bankName: "",
};

function BankDetails() {
  const { applicationId } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [bankSaved, setBankSaved] = useState(false);
  const [bankLoading, setBankLoading] = useState(false);

  const [mandate, setMandate] = useState(null);
  const [token, setToken] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [mandateLoading, setMandateLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [isBankCorrection, setIsBankCorrection] = useState(false);
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);

  const status = mandate?.status || "";
  const mandateCompleted = status === "COMPLETED";
  const mandateActive = status === "INITIATED" || status === "OTP_PENDING";
  const canCreateMandate =
    bankSaved &&
    (!mandate || status === "EXPIRED" || status === "FAILED");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: name === "ifscCode" ? value.toUpperCase() : value,
    }));

    setError("");
  };

  useEffect(() => {
    const fetchApplicationStatus = async () => {
      try {
        const response = await api.get(
          "/api/v1/applications/my-applications"
        );

        const applications = Array.isArray(response.data)
          ? response.data
          : response.data?.content || [];

        const application = applications.find(
          (item) => String(item.applicationId) === String(applicationId)
        );

        const isCorrection =
          application?.status === "SENT_BACK" &&
          application?.returnedStage === "REVIEW_AND_CONSENT";

        setIsBankCorrection(isCorrection);
      } catch (err) {
        console.error("Unable to fetch application status:", err);
        setError("Unable to verify application status. Please refresh.");
      }
    };

    fetchApplicationStatus();
  }, [applicationId]);

  // Submit corrected bank details and fresh mandate to OPS.
  const handleSubmitCorrection = async () => {
    if (!mandateCompleted) {
      setError("Please complete mandate verification first.");
      return;
    }

    setCorrectionSubmitting(true);
    setError("");
    setMessage("");

    try {
      await api.post(
        `/api/v1/applications/${applicationId}/resubmit`
      );

      setMessage("Bank Details correction submitted successfully.");

      setTimeout(() => {
        navigate("/fo/applications");
      }, 1000);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit correction. Please try again."
      );
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  // STEP 1: Save bank details.
  const handleSaveBankDetails = async (event) => {
    event.preventDefault();

    setBankLoading(true);
    setError("");
    setMessage("");

    try {
      await api.post(
        `/api/v1/applications/${applicationId}/bank-details`,
        formData
      );

      setBankSaved(true);
      setMessage("Bank details saved successfully. Mandate is now enabled.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : "Unable to save bank details.")
      );
    } finally {
      setBankLoading(false);
    }
  };

  // STEP 2: Create mandate link.
  const handleCreateMandate = async () => {
    setMandateLoading(true);
    setError("");
    setMessage("");
    setOtp("");
    setDemoOtp("");
    setOtpSent(false);
    setToken("");

    try {
      const response = await api.post(
        `/api/v1/applications/${applicationId}/mandate`
      );

      const data = response.data;
      const link = data.customerActionLink;

      if (!link) {
        throw new Error("The server did not return a customer mandate link.");
      }

      const newToken = new URL(
        link,
        window.location.origin
      ).pathname.split("/").filter(Boolean).pop();

      if (!newToken) {
        throw new Error("Unable to read the mandate token from the link.");
      }

      setToken(newToken);
      setMandate(data);
      setMessage(data.message || "Mandate link created successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to create mandate."
      );
    } finally {
      setMandateLoading(false);
    }
  };

  // STEP 3: Send or resend OTP.
  const handleSendOtp = async () => {
    if (!token) {
      setError("Create the mandate link before requesting OTP.");
      return;
    }

    setMandateLoading(true);
    setError("");
    setMessage("");
    setOtp("");
    setDemoOtp("");

    try {
      const response = await api.post(
        `/api/v1/mandates/${token}/send-otp`
      );

      const data = response.data;

      setMandate((previous) => ({
        ...previous,
        ...data,
      }));

      if (data.status === "FAILED" || data.status === "EXPIRED") {
        setOtpSent(false);
        setError(data.message || `Mandate ${data.status.toLowerCase()}.`);
        return;
      }

      setOtpSent(true);
      setDemoOtp(data.demoOtp || "");
      setMessage(data.message || "OTP generated. Enter it below.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to send OTP."
      );
    } finally {
      setMandateLoading(false);
    }
  };

  // STEP 4: Verify OTP.
  const handleVerifyOtp = async (event) => {
    event.preventDefault();

    if (!token) {
      setError("Mandate token is missing. Please create the mandate again.");
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setMandateLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post(
        `/api/v1/mandates/${token}/verify-otp`,
        { otp: otp.trim() }
      );

      const data = response.data;

      setMandate((previous) => ({
        ...previous,
        ...data,
      }));

      if (data.status === "COMPLETED") {
        setOtpSent(false);
        setOtp("");
        setDemoOtp("");
        setMessage("Mandate completed successfully.");
      } else if (data.status === "FAILED") {
        setOtpSent(false);
        setOtp("");
        setDemoOtp("");
        setError(data.message || "Maximum OTP attempts reached.");
      } else if (data.status === "INITIATED") {
        // Backend uses INITIATED when the OTP has expired.
        setOtpSent(false);
        setOtp("");
        setDemoOtp("");
        setMessage(data.message || "OTP expired. Please request a new OTP.");
      } else {
        setError(data.message || "Incorrect OTP. Please try again.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "OTP verification failed. Please try again."
      );
    } finally {
      setMandateLoading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(mandate.customerActionLink);
      setMessage("Customer mandate link copied.");
      setError("");
    } catch {
      setError("Unable to copy the link. Please copy it manually.");
    }
  };

  return (
    <main className="bank-details-page">
      <header className="bank-details-heading">
        <div>
          <h1>Bank Details & Mandate</h1>
          <p>
            Save the customer's bank information and complete mandate
            verification.
          </p>
        </div>

        <div className="application-reference">
          Application ID: <strong>{applicationId}</strong>
        </div>
      </header>

      {error && (
        <div className="bank-message bank-error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="bank-message bank-success" role="status">
          {message}
        </div>
      )}

      {/* STEP 1: BANK DETAILS — always visible */}
      <section className="bank-details-card">
        <div className="bank-card-title">
          <div>
            <span className="bank-step-label">STEP 1</span>
            <h2>Bank Account Information</h2>
            <p>Enter the customer's bank account details.</p>
          </div>

          <span className={bankSaved ? "step-status done" : "step-status"}>
            {bankSaved ? "Completed" : "Pending"}
          </span>
        </div>

        <form onSubmit={handleSaveBankDetails}>
          <div className="bank-details-grid">
            <div className="bank-field">
              <label htmlFor="accountHolderName">Account Holder Name</label>
              <input
                id="accountHolderName"
                name="accountHolderName"
                value={formData.accountHolderName}
                onChange={handleChange}
                placeholder="Enter account holder name"
                disabled={bankSaved}
                required
              />
            </div>

            <div className="bank-field">
              <label htmlFor="accountNumber">Account Number</label>
              <input
                id="accountNumber"
                name="accountNumber"
                value={formData.accountNumber}
                onChange={handleChange}
                inputMode="numeric"
                placeholder="Enter account number"
                disabled={bankSaved}
                required
              />
            </div>

            <div className="bank-field">
              <label htmlFor="ifscCode">IFSC Code</label>
              <input
                id="ifscCode"
                name="ifscCode"
                value={formData.ifscCode}
                onChange={handleChange}
                placeholder="SBIN0001234"
                maxLength={11}
                disabled={bankSaved}
                required
              />
            </div>

            <div className="bank-field">
              <label htmlFor="bankName">Bank Name</label>
              <input
                id="bankName"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                placeholder="Enter bank name"
                disabled={bankSaved}
                required
              />
            </div>
          </div>

          {!bankSaved ? (
            <div className="bank-form-actions">
              <button
                type="submit"
                className="bank-primary-button"
                disabled={bankLoading}
              >
                {bankLoading ? "Saving..." : "Save Bank Details"}
              </button>
            </div>
          ) : (
            <p className="bank-inline-success">
              ✓ Bank details saved. Mandate registration is enabled.
            </p>
          )}
        </form>
      </section>

      {/* STEP 2: MANDATE — always visible, enabled after bank save */}
      <section className={`bank-details-card ${!bankSaved ? "locked-card" : ""}`}>
        <div className="bank-card-title">
          <div>
            <span className="bank-step-label">STEP 2</span>
            <h2>Mandate Registration</h2>
            <p>
              Create the customer mandate link and complete OTP verification.
            </p>
          </div>

          <span
            className={
              mandateCompleted
                ? "step-status done"
                : bankSaved
                  ? "step-status"
                  : "step-status locked"
            }
          >
            {mandateCompleted
              ? "Completed"
              : !bankSaved
                ? "Locked"
                : status || "Pending"}
          </span>
        </div>

        {!bankSaved && (
          <p className="bank-lock-message">
            Save Bank Details in Step 1 to enable Mandate Registration.
          </p>
        )}

        {canCreateMandate && (
          <button
            type="button"
            className="bank-primary-button"
            onClick={handleCreateMandate}
            disabled={!bankSaved || mandateLoading}
          >
            {mandateLoading
              ? "Creating Mandate..."
              : status === "EXPIRED" || status === "FAILED"
                ? "Create New Mandate"
                : "Create Mandate"}
          </button>
        )}

        {mandate && (
          <div className="mandate-details">
            <div className="mandate-reference">
              <span>Mandate Reference</span>
              <strong>{mandate.mandateReference || "—"}</strong>
            </div>

            <div className="mandate-reference">
              <span>Mandate Status</span>
              <strong>{status.replaceAll("_", " ") || "—"}</strong>
            </div>

            {mandate.customerActionLink && mandateActive && (
              <div className="mandate-link-area">
                <label htmlFor="customerMandateLink">
                  Customer Mandate Link
                </label>

                <div className="mandate-link-row">
                  <input
                    id="customerMandateLink"
                    value={mandate.customerActionLink}
                    readOnly
                  />

                  <button
                    type="button"
                    className="bank-secondary-button"
                    onClick={handleCopyLink}
                  >
                    Copy Link
                  </button>
                </div>
                <small>Customer link validity: 5 minutes.</small>
              </div>
            )}

            {mandateActive && (
              <div className="otp-section">
                <h3>OTP Verification</h3>
                <p>
                  Send an OTP to the customer. OTP validity is 2 minutes.
                </p>

                <button
                  type="button"
                  className="bank-primary-button"
                  onClick={handleSendOtp}
                  disabled={mandateLoading}
                >
                  {mandateLoading
                    ? "Please wait..."
                    : otpSent
                      ? "Resend OTP"
                      : "Send OTP"}
                </button>

                {otpSent && (
                  <>
                    {demoOtp && (
                      <div className="demo-otp-card">
                        <span>Demo OTP</span>
                        <strong>{demoOtp}</strong>
                        <small>Development/demo mode only.</small>
                      </div>
                    )}

                    <form onSubmit={handleVerifyOtp}>
                      <div className="bank-field">
                        <label htmlFor="mandateOtp">Enter 6-digit OTP</label>
                        <input
                          id="mandateOtp"
                          value={otp}
                          onChange={(event) =>
                            setOtp(
                              event.target.value.replace(/\D/g, "").slice(0, 6)
                            )
                          }
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="Enter OTP"
                          required
                        />
                      </div>

                      <p className="otp-help">
                        Maximum 3 incorrect attempts are allowed.
                        {mandate.attemptsRemaining !== undefined &&
                          ` Attempts remaining: ${mandate.attemptsRemaining}.`}
                      </p>

                      <button
                        type="submit"
                        className="bank-primary-button"
                        disabled={mandateLoading || otp.length !== 6}
                      >
                        {mandateLoading ? "Verifying..." : "Verify OTP"}
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}

            {status === "FAILED" && (
              <p className="bank-error-text">
                This mandate attempt failed. You can create a new mandate.
              </p>
            )}

            {status === "EXPIRED" && (
              <p className="bank-error-text">
                The mandate link expired. Create a new mandate to continue.
              </p>
            )}

            {mandateCompleted && (
              <div className="bank-inline-success">
                ✓ Mandate verification completed successfully.

                {isBankCorrection ? (
                  <button
                    type="button"
                    className="bank-primary-button"
                    onClick={handleSubmitCorrection}
                    disabled={correctionSubmitting}
                  >
                    {correctionSubmitting
                      ? "Submitting..."
                      : "Submit Correction"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="bank-primary-button"
                    onClick={() =>
                      navigate(`/fo/applications/${applicationId}/documents`)
                    }
                  >
                    Continue to KFS & Agreement →
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default BankDetails;