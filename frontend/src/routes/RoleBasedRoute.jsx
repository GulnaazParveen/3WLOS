

import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

function RoleBasedRoute({ allowedRole }) {
  // Role is stored inside the user object in our current authSlice.
  const role = useSelector((state) => state.auth.user?.role);

  if (role !== allowedRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

export default RoleBasedRoute;

