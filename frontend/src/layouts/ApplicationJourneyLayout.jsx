import { Outlet, useLocation } from "react-router-dom";
import "./ApplicationJourneyLayout.css";

const journeySteps = [
  { number: 1, label: "Customer & Loan Details", path: "new" },
  { number: 2, label: "KYC & Eligibility", path: "kyc" },
  { number: 3, label: "Bank Details & Mandate", path: "bank-details" },
  { number: 4, label: "KFS & Agreement", path: "documents" },
  { number: 5, label: "Final Review & Disbursement", path: "final-review" },
];

function ApplicationJourneyLayout() {
  const location = useLocation();

  // Identify the current journey step from the URL.
  const currentStep = journeySteps.findIndex((step) =>
    location.pathname.endsWith(`/${step.path}`)
  ) + 1;

   const isCorrection = location.state?.isCorrection === true;

  return (
    <div className="journey-layout">
      <aside className="journey-sidebar">
        <h3>Onboarding Journey</h3>

        <div className="journey-step-list">
          {journeySteps.map((step) => {
             const isCompleted =
              currentStep > step.number ||
              (isCorrection && step.number === 1);
            const isActive = currentStep === step.number;

            return (
              <div
                key={step.number}
                className={`journey-step ${
                  isActive ? "journey-step-active" : ""
                } ${isCompleted ? "journey-step-completed" : ""}`}
              >
                <span className="journey-step-icon">
                  {isCompleted ? "✓" : step.number}
                </span>

                <span>{step.label}</span>
              </div>
            );
          })}
        </div>
      </aside>

      <section className="journey-content">
        <Outlet />
      </section>
    </div>
  );
}

export default ApplicationJourneyLayout;