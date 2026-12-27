
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

import {
  createApplication,
  submitApplication,
} from "../../features/applications/applicationsSlice";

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

  // Read application data and API statuses from Redux.
  const {
    currentApplication,
    createStatus,
    createError,
    submitStatus,
    submitError,
  } = useSelector((state) => state.applications);

  // Store the values entered by the FO in the form.
  const [formData, setFormData] = useState(initialForm);

  // Disable the Continue button while either API is running.
  const isLoading =
    createStatus === "loading" || submitStatus === "loading";

  // Update the relevant field without changing other form values.
  const handleChange = (section, field, value) => {
    setFormData((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));
  };

  // STEP 1: Create the application and STEP 2: Submit it to KYC.
  // Both API calls happen when the FO clicks the Continue button.
  const handleCreateApplication = async (event) => {
    event.preventDefault();

    // Convert numeric input values from strings to numbers.
    // HTML input fields normally provide their values as strings.
    const payload = {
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
    };

    try {
      let applicationId = currentApplication?.applicationId;

      // STEP 1: Create the application only if it has not already
      // been created. This prevents duplicate applications if the
      // creation succeeds but the submit API fails.
      if (!applicationId) {
        const createdApplication = await dispatch(
          createApplication(payload)
        ).unwrap();

        // The backend returns the newly generated application ID.
        applicationId = createdApplication.applicationId;
      }

      // Stop here if the backend did not return an application ID.
      if (!applicationId) {
        throw new Error("Application ID was not returned by the server.");
      }

      // STEP 2: Submit the application to advance it to the KYC stage.
      await dispatch(submitApplication(applicationId)).unwrap();

      // STEP 3: Navigate to KYC only after both API calls succeed.
      navigate(`/fo/applications/${applicationId}/kyc`);
    } catch (error) {
      // The rejected Redux thunks store their respective errors in Redux.
      // The error messages are displayed below the form.
      console.error("Unable to create or submit application:", error);
    }
  };

  // Convert the Redux creation error into readable text for the UI.
  const errorMessage =
    typeof createError === "string"
      ? createError
      : createError?.message || "Unable to create application. Please try again.";

  // Convert the Redux submission error into readable text for the UI.
  const submitErrorMessage =
    typeof submitError === "string"
      ? submitError
      : submitError?.message || "Unable to submit application. Please try again.";

  return (
    <div className="new-application">
      <div className="module-heading">
        <div>
          <h1>Customer & Loan Details</h1>
          <p>Enter the customer, vehicle and loan information.</p>
        </div>
      </div>

      {/* 
        There is no intermediate success screen.
        The form stays visible until both API calls succeed.
      */}
      <form onSubmit={handleCreateApplication}>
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

        {/* DISPLAY APPLICATION CREATION ERRORS */}
        {createError && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}

        {/* DISPLAY APPLICATION SUBMISSION ERRORS */}
        {submitError && (
          <p className="form-error" role="alert">
            {submitErrorMessage}
          </p>
        )}

        {/* FORM ACTION BUTTONS */}
        <div className="form-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("/fo/dashboard")}
            disabled={isLoading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={isLoading}
          >
            {createStatus === "loading"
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
