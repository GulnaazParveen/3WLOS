
import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

function ProtectedRoute() {
  const { isInitializing, isAuthenticated } = useSelector(
    (state) => state.auth
  );

  const location = useLocation();

  if (isInitializing) {
    return <p>Checking your session...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
