
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { logoutUser } from "../../features/auth/authThunks";

function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, role } = useSelector((state) => state.auth);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    setError("");

    try {
      await dispatch(logoutUser()).unwrap();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err || "Unable to logout. Please try again.");
    }
  };

  return (
    <div>
      <h1>Operations Dashboard</h1>
      <p>Welcome, {user?.loginId}</p>
      <p>Role: {role}</p>

      {error && <p>{error}</p>}

      <button onClick={handleLogout}>Logout</button>
    </div>
  );
}

export default Dashboard;
