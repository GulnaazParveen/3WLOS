
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

import {
  createApplication,
  submitApplication,
} from "../../features/applications/applicationsSlice";

import api from "../../services/api";
import "./NewApplication.css";

const initialForm = {
  customer: {
    name: "",
    age: "",
    mobile: "",
    pan: "",
    address: "",
  },
  vehicle: {
    vehicleType: "THREE_WHEELER",
    vehiclePrice: "",
  },
  loan: {
    loanAmount: "",
    tenureMonths: "",
  },
};

function NewApplication() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { applicationId } = useParams();

  const isEditMode = Boolean(applicationId);

  const {
    currentApplication,
    createStatus,
    createError,
    submitStatus,
    submitError,
  } = useSelector((state) => state.applications);

  const [formData, setFormData] = useState(initialForm);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [correctionSubmitting, setCorrectionSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const isLoading =
    createStatus === "loading" ||
    submitStatus === "loading" ||
    correctionSubmitting;

  // Load existing application data when opened in edit mode.
  useEffect(() => {
    if (!isEditMode) return;

    const fetchExistingApplication = async () => {
      try {
        setLoadingExisting(true);
        setFormError("");

        const response = await api.get(
          `/api/v1/applications/${applicationId}`
        );

        const application = response.data;

        setFormData({
          customer: {
            name: application.customer?.name ?? "",
            age: application.customer?.age ?? "",
            mobile: application.customer?.mobile ?? "",
            pan: application.customer?.pan ?? "",
            address: application.customer?.address ?? "",
          },
          vehicle: {
            vehicleType:
              application.vehicle?.vehicleType ?? "THREE_WHEELER",
            vehiclePrice: application.vehicle?.vehiclePrice ?? "",
          },
          loan: {
            loanAmount: application.loan?.loanAmount ?? "",
            tenureMonths: application.loan?.tenureMonths ?? "",
          },
        });
      } catch (error) {
        console.error("Unable to load application:", error);

        setFormError(
          error.response?.data?.message ||
          "Unable to load existing application details."
        );
      } finally {
        setLoadingExisting(false);
      }
    };

    fetchExistingApplication();
  }, [applicationId, isEditMode]);

  const handleChange = (section, field, value) => {
    setFormData((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));
  };

  const buildPayload = () => ({
    customer: {
      ...formData.customer,
      age: Number(formData.customer.age),
    },
    vehicle: {
      ...formData.vehicle,
      vehiclePrice: Number(formData.vehicle.vehiclePrice),
    },
    loan: {
      ...formData.loan,
      loanAmount: Number(formData.loan.loanAmount),
      tenureMonths: Number(formData.loan.tenureMonths),
    },
  });

  // Stage 1 correction: update existing records, then resubmit.
  const handleCorrectionSubmit = async (event) => {
    event.preventDefault();

    try {
      setFormError("");
      setCorrectionSubmitting(true);

      const payload = buildPayload();

      // Update existing Customer, Vehicle and Loan.
      await api.post(
        `/api/v1/applications/${applicationId}/correct-customer-loan`,
        payload
      );

      // Resubmit the same application after successful correction.
      await api.post(
        `/api/v1/applications/${applicationId}/resubmit`
      );

      navigate("/fo/applications");
    } catch (error) {
      console.error("Unable to submit correction:", error);

      setFormError(
        error.response?.data?.message ||
        error.message ||
        "Unable to update and resubmit application."
      );
    } finally {
      setCorrectionSubmitting(false);
    }
  };

  // Normal new application flow remains unchanged.
  const handleCreateApplication = async (event) => {
    event.preventDefault();

    try {
      setFormError("");

      const payload = buildPayload();

      let id = currentApplication?.applicationId;

      if (!id) {
        const createdApplication = await dispatch(
          createApplication(payload)
        ).unwrap();

        id = createdApplication.applicationId;
      }

      if (!id) {
        throw new Error("Application ID was not returned by the server.");
      }

      await dispatch(submitApplication(id)).unwrap();

      navigate(`/fo/applications/${id}/kyc`);
    } catch (error) {
      console.error("Unable to create or submit application:", error);

      setFormError(
        typeof error === "string"
          ? error
          : error?.message || "Unable to create application. Please try again."
      );
    }
  };

  const handleFormSubmit = isEditMode
    ? handleCorrectionSubmit
    : handleCreateApplication;

  const errorMessage =
    formError ||
    (typeof createError === "string"
      ? createError
      : createError?.message) ||
    (typeof submitError === "string"
      ? submitError
      : submitError?.message);

  if (loadingExisting) {
    return (
      <div className="new-application">
        <p>Loading existing application details...</p>
      </div>
    );
  }

  return (
    <div className="new-application">
      <div className="module-heading">
        <div>
          <h1>Customer & Loan Details</h1>
          <p>
            {isEditMode
              ? `Correct the details for Application #${applicationId}.`
              : "Enter the customer, vehicle and loan information."}
          </p>
        </div>
      </div>

      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      <form onSubmit={handleFormSubmit}>
        {/* CUSTOMER INFORMATION */}
        <section className="form-section">
          <h2>Customer Information</h2>

          <div className="form-grid">
            <div className="form-field">
              <label>Customer Name *</label>
              <input
                type="text"
                value={formData.customer.name}
                onChange={(e) =>
                  handleChange("customer", "name", e.target.value)
                }
                placeholder="Enter customer name"
                required
              />
            </div>

            <div className="form-field">
              <label>Age *</label>
              <input
                type="number"
                min="18"
                max="70"
                value={formData.customer.age}
                onChange={(e) =>
                  handleChange("customer", "age", e.target.value)
                }
                placeholder="Enter age"
                required
              />
            </div>

            <div className="form-field">
              <label>Mobile Number *</label>
              <input
                type="tel"
                value={formData.customer.mobile}
                onChange={(e) =>
                  handleChange("customer", "mobile", e.target.value)
                }
                placeholder="10-digit mobile number"
                pattern="[0-9]{10}"
                maxLength="10"
                required
              />
            </div>

            <div className="form-field">
              <label>PAN Number *</label>
              <input
                type="text"
                value={formData.customer.pan}
                onChange={(e) =>
                  handleChange(
                    "customer",
                    "pan",
                    e.target.value.toUpperCase()
                  )
                }
                placeholder="Enter PAN number"
                required
              />
            </div>

            <div className="form-field full-width">
              <label>Address *</label>
              <textarea
                value={formData.customer.address}
                onChange={(e) =>
                  handleChange("customer", "address", e.target.value)
                }
                placeholder="Enter customer address"
                rows="3"
                required
              />
            </div>
          </div>
        </section>

        {/* VEHICLE INFORMATION */}
        <section className="form-section">
          <h2>Vehicle Information</h2>

          <div className="form-grid">
            <div className="form-field">
              <label>Vehicle Type *</label>
              <select
                value={formData.vehicle.vehicleType}
                onChange={(e) =>
                  handleChange("vehicle", "vehicleType", e.target.value)
                }
                required
              >
                <option value="THREE_WHEELER">Three Wheeler</option>
              </select>
            </div>

            <div className="form-field">
              <label>Vehicle Price (₹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={formData.vehicle.vehiclePrice}
                onChange={(e) =>
                  handleChange("vehicle", "vehiclePrice", e.target.value)
                }
                placeholder="Enter vehicle price"
                required
              />
            </div>
          </div>
        </section>

        {/* LOAN INFORMATION */}
        <section className="form-section">
          <h2>Loan Information</h2>

          <div className="form-grid">
            <div className="form-field">
              <label>Loan Amount (₹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={formData.loan.loanAmount}
                onChange={(e) =>
                  handleChange("loan", "loanAmount", e.target.value)
                }
                placeholder="Enter loan amount"
                required
              />
            </div>

            <div className="form-field">
              <label>Tenure (Months) *</label>
              <input
                type="number"
                min="6"
                max="84"
                value={formData.loan.tenureMonths}
                onChange={(e) =>
                  handleChange("loan", "tenureMonths", e.target.value)
                }
                placeholder="6 to 84 months"
                required
              />
            </div>
          </div>
        </section>

        <div className="form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              navigate(isEditMode ? "/fo/applications" : "/fo/dashboard")
            }
            disabled={isLoading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={isLoading}
          >
            {isEditMode
              ? correctionSubmitting
                ? "Submitting Correction..."
                : "Submit Correction"
              : createStatus === "loading"
                ? "Creating Application..."
                : submitStatus === "loading"
                  ? "Moving to KYC..."
                  : "Continue"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default NewApplication;
