import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Outlet, useNavigate } from "react-router-dom";

import { logoutUser } from "../features/auth/authThunks";
import "./AppLayout.css";

function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Both FO and OPS user details come from the same Redux auth state.
  const user = useSelector((state) => state.auth.user);

  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Display the role in a user-friendly format.
  const roleLabel =
    user?.role === "FO"
      ? "Field Officer"
      : user?.role === "OPS"
        ? "Operations"
        : "User";

  const handleLogout = async () => {
    setLogoutError("");
    setIsLoggingOut(true);

    try {
      // Call the backend logout API and clear the authenticated session.
      await dispatch(logoutUser()).unwrap();

      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(
        typeof error === "string"
          ? error
          : "Unable to logout. Please try again."
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="app-brand">
          <div className="app-brand-mark">3W</div>

          <div>
            <h2>3W LOS</h2>
            <p>Loan Origination System</p>
          </div>
        </div>

        <div className="app-user-section">
          <div className="app-user-info">
            <strong>{user?.loginId || "User"}</strong>
            <span>{roleLabel}</span>
          </div>

          <button
            className="app-logout-button"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </header>

      {logoutError && (
        <div className="app-logout-error" role="alert">
          {logoutError}
        </div>
      )}

      {/* Each role's page is rendered here through React Router Outlet. */}
      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;