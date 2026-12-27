
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { loginUser } from "../features/auth/authThunks";
import { clearAuthError } from "../features/auth/authSlice";

import "./Login.css";

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Read the existing Redux state.
const {
  status,
  error,
  isAuthenticated,
  isInitializing,
  user,
} = useSelector((state) => state.auth);

  // Derive loading state from the existing status property.
  const isLoading = status === "loading";

  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");


// If the refresh token restores an existing session,
// do not show the login form again.
// Redirect the authenticated user to the correct dashboard.
useEffect(() => {
  // Wait until the startup refresh request has finished.
  if (isInitializing) {
    return;
  }

  // If the session was successfully restored, redirect by role.
  if (isAuthenticated && user?.role === "FO") {
    navigate("/fo/dashboard", { replace: true });
  } else if (isAuthenticated && user?.role === "OPS") {
    navigate("/ops/dashboard", { replace: true });
  }
}, [isInitializing, isAuthenticated, user, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const result = await dispatch(
      loginUser({
        loginId: loginId.trim(),
        password,
      })
    );

    // Navigate only after successful authentication.
    if (loginUser.fulfilled.match(result)) {
      const role = result.payload.role;

      if (role === "FO") {
        navigate("/fo/dashboard", { replace: true });
      } else if (role === "OPS") {
        navigate("/ops/dashboard", { replace: true });
      } else {
        navigate("/unauthorized", { replace: true });
      }
    }
  };

  // Do not display the login form while checking the refresh-token session.
   if (isInitializing) {
    return <p>Checking your session...</p>;
  }

  return (
    <main className="login-page">
      <section className="login-card">

        {/* LOS branding */}
        <div className="login-brand">
          <div className="brand-mark">3W</div>
          <h1>Loan Origination System</h1>
          <p>Secure application management portal</p>
        </div>

        {/* Login heading */}
        <div className="login-heading">
          <h2>Welcome back</h2>
          <p>Sign in to continue to your account.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="loginId">Login ID</label>

            <input
              id="loginId"
              type="text"
              placeholder="Enter your Login ID"
              value={loginId}
              onChange={(event) => {
                setLoginId(event.target.value);

                // Clear an old error when the user edits the input.
                dispatch(clearAuthError());
              }}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                dispatch(clearAuthError());
              }}
              autoComplete="current-password"
              required
            />
          </div>

          {/* Display login errors */}
          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={isLoading || !loginId.trim() || !password}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="login-footer">
          Secure access for authorized users only.
        </p>

      </section>
    </main>
  );
}

export default Login;
