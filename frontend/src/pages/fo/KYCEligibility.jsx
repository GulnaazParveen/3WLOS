
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";

import {
  uploadKycDocument,
  checkEligibility,
} from "../../features/kyc/kycThunks";

import { clearEligibilityResult } from "../../features/kyc/kycSlice";

import "./KYCEligibility.css";

// Convert different backend error formats into readable text.
function getErrorMessage(error) {
  if (typeof error === "string") return error;

  if (error?.message) return error.message;

  if (error?.errors) {
    return Object.values(error.errors).join(", ");
  }

  return "Something went wrong. Please try again.";
}

function KYCEligibility() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { applicationId } = useParams();

  // Read Module 2 data from Redux.
  const {
    kycDocuments,
    uploadStatus,
    uploadError,
    eligibilityResult,
    eligibilityStatus,
    eligibilityError,
  } = useSelector((state) => state.kyc);

  const [documentType, setDocumentType] = useState("PAN");
  const [selectedFile, setSelectedFile] = useState(null);

  const [licenseDetails, setLicenseDetails] = useState({
    licenseNumber: "",
    issueDate: "",
    expiryDate: "",
    dateOfBirth: "",
  });

  const [formError, setFormError] = useState("");

  const isUploading = uploadStatus === "loading";
  const isChecking = eligibilityStatus === "loading";

  const hasUploadedDocument = kycDocuments.length > 0;

  // Continue is enabled only when the backend confirms eligibility.
  const isEligible =
    eligibilityStatus === "succeeded" &&
    eligibilityResult?.overallStatus === "ELIGIBLE";

  // Select PAN or Aadhaar file.
  const handleFileChange = (event) => {
    setSelectedFile(event.target.files?.[0] || null);
    setFormError("");
  };

  // Upload document to backend.
  const handleUpload = async () => {
    setFormError("");

    if (!selectedFile) {
      setFormError("Please select a document first.");
      return;
    }

    try {
      await dispatch(
        uploadKycDocument({
          applicationId,
          documentType,
          file: selectedFile,
        })
      ).unwrap();

      setSelectedFile(null);

      // Clear file input after successful upload.
      const fileInput = document.getElementById("kyc-document-file");
      if (fileInput) fileInput.value = "";
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  // Update driving licence details.
  const handleLicenseChange = (event) => {
    const { name, value } = event.target;

    setLicenseDetails((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");

    // Previous result is no longer valid after editing details.
    dispatch(clearEligibilityResult());
  };

  // Call backend eligibility API.
  const handleEligibilityCheck = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!hasUploadedDocument) {
      setFormError("Please upload PAN or Aadhaar first.");
      return;
    }

    if (
      !licenseDetails.licenseNumber.trim() ||
      !licenseDetails.issueDate ||
      !licenseDetails.expiryDate ||
      !licenseDetails.dateOfBirth
    ) {
      setFormError("Please fill in all driving licence details.");
      return;
    }

    try {
      await dispatch(
        checkEligibility({
          applicationId,
          licenseDetails: {
            ...licenseDetails,
            licenseNumber: licenseDetails.licenseNumber.trim(),
          },
        })
      ).unwrap();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  // Continue to the next application stage.
  const handleContinue = () => {
  if (!isEligible) return;

  navigate(`/fo/applications/${applicationId}/bank-details`);
};

  return (
    <div className="kyc-page">

      {/* Page heading */}
      <div className="kyc-page-heading">
        <div>
          <h1>KYC & Eligibility</h1>
          <p>Upload customer documents and verify loan eligibility.</p>
        </div>

        <div className="application-reference">
          Application ID: <strong>{applicationId}</strong>
        </div>
      </div>

      {/* General frontend/API error */}
      {formError && (
        <div className="kyc-alert kyc-alert-error" role="alert">
          {formError}
        </div>
      )}

      {/* STEP 1: Document upload */}
      <section className="kyc-card">
        <div className="kyc-section-heading">
          <div>
            <span className="kyc-step">STEP 1</span>
            <h2>KYC Document Upload</h2>
            <p>Upload at least one identity document.</p>
          </div>

          {hasUploadedDocument && (
            <span className="kyc-status-success">
              ✓ Document uploaded
            </span>
          )}
        </div>

        <div className="kyc-upload-form">
          <div className="kyc-field">
            <label htmlFor="documentType">Document Type</label>

            <select
              id="documentType"
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value)}
              disabled={isUploading}
            >
              <option value="PAN">PAN Card</option>
              <option value="AADHAAR">Aadhaar Card</option>
            </select>
          </div>

          <div className="kyc-field">
            <label htmlFor="kyc-document-file">Choose Document</label>

            <input
              id="kyc-document-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </div>

          <button
            type="button"
            className="kyc-primary-button"
            onClick={handleUpload}
            disabled={isUploading || !selectedFile}
          >
            {isUploading ? "Uploading..." : "Upload Document"}
          </button>
        </div>

        {uploadError && (
          <p className="kyc-inline-error">
            {getErrorMessage(uploadError)}
          </p>
        )}

        {kycDocuments.length > 0 && (
          <div className="uploaded-documents">
            <h3>Uploaded Documents</h3>

            {kycDocuments.map((document) => (
              <div
                className="uploaded-document"
                key={document.documentType}
              >
                <div>
                  <strong>{document.documentType}</strong>
                  <span>{document.fileName}</span>
                </div>

                <span className="kyc-status-success">
                  ✓ Uploaded
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* STEP 2: Driving licence details */}
      <section className="kyc-card">
        <div className="kyc-section-heading">
          <div>
            <span className="kyc-step">STEP 2</span>
            <h2>Driving Licence Details</h2>
            <p>Enter the customer's driving licence information.</p>
          </div>
        </div>

        <form onSubmit={handleEligibilityCheck}>
          <div className="kyc-form-grid">

            <div className="kyc-field">
              <label htmlFor="licenseNumber">
                Driving Licence Number
              </label>

              <input
                id="licenseNumber"
                name="licenseNumber"
                type="text"
                placeholder="Enter licence number"
                value={licenseDetails.licenseNumber}
                onChange={handleLicenseChange}
                required
              />
            </div>

            <div className="kyc-field">
              <label htmlFor="dateOfBirth">Date of Birth</label>

              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                value={licenseDetails.dateOfBirth}
                onChange={handleLicenseChange}
                required
              />
            </div>

            <div className="kyc-field">
              <label htmlFor="issueDate">Licence Issue Date</label>

              <input
                id="issueDate"
                name="issueDate"
                type="date"
                value={licenseDetails.issueDate}
                onChange={handleLicenseChange}
                required
              />
            </div>

            <div className="kyc-field">
              <label htmlFor="expiryDate">Licence Expiry Date</label>

              <input
                id="expiryDate"
                name="expiryDate"
                type="date"
                value={licenseDetails.expiryDate}
                onChange={handleLicenseChange}
                required
              />
            </div>

          </div>

          <div className="kyc-form-actions">
            <button
              type="submit"
              className="kyc-primary-button"
              disabled={isChecking || !hasUploadedDocument}
            >
              {isChecking ? "Checking Eligibility..." : "Check Eligibility"}
            </button>
          </div>
        </form>

        {eligibilityError && (
          <div className="kyc-alert kyc-alert-error" role="alert">
            {getErrorMessage(eligibilityError)}
          </div>
        )}
      </section>

      {/* STEP 3: Eligibility result */}
      {eligibilityResult && eligibilityStatus === "succeeded" && (
        <section className="kyc-card eligibility-result">

          {/* One clear success/failure message */}
          <div
            className={`eligibility-banner ${
              isEligible ? "eligibility-banner-success" : "eligibility-banner-failed"
            }`}
            role="status"
          >
            <div className="eligibility-icon">
              {isEligible ? "✓" : "!"}
            </div>

            <div>
              <h2>
                {isEligible
                  ? "Customer is Eligible"
                  : "Customer is Not Eligible"}
              </h2>

              <p>
                {eligibilityResult.message ||
                  (isEligible
                    ? "The customer meets the loan eligibility criteria."
                    : "The customer does not meet the loan eligibility criteria.")}
              </p>
            </div>
          </div>

          {/* Eligibility information */}
          <h3 className="eligibility-details-heading">
            Customer & Loan Details
          </h3>

          <div className="eligibility-summary">
            <div>
              <span>Customer Age</span>
              <strong>{eligibilityResult.age ?? "-"} years</strong>
            </div>

            <div>
              <span>Driving Experience</span>
              <strong>{eligibilityResult.experienceYears ?? "-"} years</strong>
            </div>

            <div>
              <span>Loan Amount</span>
              <strong>₹{eligibilityResult.loanAmount ?? "-"}</strong>
            </div>

            <div>
              <span>Vehicle Price</span>
              <strong>₹{eligibilityResult.vehiclePrice ?? "-"}</strong>
            </div>

            <div>
              <span>Maximum Eligible Loan</span>
              <strong>
                ₹{eligibilityResult.maxEligibleLoanAmount ?? "-"}
              </strong>
            </div>

            <div>
              <span>LTV Percentage</span>
              <strong>{eligibilityResult.ltvPercentage ?? "-"}%</strong>
            </div>

            <div>
              <span>Licence Expiry</span>
              <strong>{eligibilityResult.licenseExpiryDate ?? "-"}</strong>
            </div>

            <div>
              <span>Remaining Licence Validity</span>
              <strong>
                {eligibilityResult.licenseValidityRemainingMonths ?? "-"} months
              </strong>
            </div>
          </div>

          {/* Continue button */}
          <div className="kyc-form-actions">
            <button
              type="button"
              className="kyc-primary-button"
              onClick={handleContinue}
              disabled={!isEligible}
            >
              Continue →
            </button>
          </div>

        </section>
      )}
    </div>
  );
}

export default KYCEligibility;
