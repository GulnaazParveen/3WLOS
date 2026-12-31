
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../../features/auth/authThunks";
import { fetchOpsApplications } from "../../features/ops/opsApplicationsSlice";
import "./Dashboard.css";

function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, role } = useSelector((state) => state.auth);
  const {
    applications,
    listStatus,
    error: listError,
  } = useSelector((state) => state.opsApplications);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  // Load the OPS application list when the dashboard opens.
  useEffect(() => {
    dispatch(fetchOpsApplications());
  }, [dispatch]);

  // Calculate dashboard summary counts from the fetched applications.
  const counts = useMemo(() => ({
    total: applications.length,
    submitted: applications.filter((a) => a.status === "SUBMITTED").length,
    approved: applications.filter((a) => a.status === "APPROVED").length,
    disbursed: applications.filter((a) => a.status === "DISBURSED").length,
    sentBack: applications.filter((a) => a.status === "SENT_BACK").length,
  }), [applications]);

  // Apply the selected status filter and search text.
  const filteredApplications = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesFilter =
        activeFilter === "ALL" || application.status === activeFilter;

      const matchesSearch =
        !search ||
        String(application.applicationId).toLowerCase().includes(search) ||
        (application.customerName || "").toLowerCase().includes(search) ||
        (application.mobile || "").toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    });
  }, [applications, activeFilter, searchTerm]);

  // Refresh the dashboard list.
  const handleRefresh = () => {
    dispatch(fetchOpsApplications());
  };

  // Open the application review page.
  const handleViewApplication = (applicationId) => {
    navigate(`/ops/applications/${applicationId}`);
  };


  const formatDate = (dateValue) => {
    if (!dateValue) return "—";

    const date = new Date(dateValue);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
  };

  return (
    <div className="ops-dashboard">
      <div className="ops-header">
        <div>
          <h1>Operations Dashboard</h1>
          <p>Welcome, {user?.loginId || "OPS User"}</p>
          <span className="ops-role">Role: {role}</span>
        </div>

        {/* Only refresh belongs here. Logout is already in the common header. */}
        <button
          className="ops-refresh-button"
          onClick={handleRefresh}
          disabled={listStatus === "loading"}
        >
          {listStatus === "loading" ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Summary cards show the current application counts. */}
      <div className="ops-summary-grid">
        <div className="ops-summary-card">
          <span>Total Applications</span>
          <strong>{counts.total}</strong>
        </div>

        <div className="ops-summary-card pending">
          <span>Pending Review</span>
          <strong>{counts.submitted}</strong>
        </div>

        <div className="ops-summary-card approved">
          <span>Approved</span>
          <strong>{counts.approved}</strong>
        </div>

        <div className="ops-summary-card disbursed">
          <span>Disbursed</span>
          <strong>{counts.disbursed}</strong>
        </div>

        <div className="ops-summary-card sent-back">
          <span>Sent Back</span>
          <strong>{counts.sentBack}</strong>
        </div>
      </div>

      <section className="ops-applications-section">
        <div className="ops-section-heading">
          <div>
            <h2>Loan Applications</h2>
            <p>Review and manage submitted loan applications.</p>
          </div>
        </div>

        {/* Search by application ID, customer name or mobile number. */}
        <div className="ops-toolbar">
          <input
            type="text"
            placeholder="Search application ID, customer or mobile..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          <select
            value={activeFilter}
            onChange={(event) => setActiveFilter(event.target.value)}
          >
            <option value="ALL">All Applications</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="SENT_BACK">Sent Back</option>
            <option value="APPROVED">Approved</option>
            <option value="DISBURSED">Disbursed</option>
          </select>
        </div>

        {listStatus === "loading" && (
          <p className="ops-info">Loading applications...</p>
        )}

        {listStatus === "failed" && (
          <div className="ops-error">
            {typeof listError === "string"
              ? listError
              : "Unable to load applications."}
            <button onClick={handleRefresh}>Try Again</button>
          </div>
        )}

        {listStatus === "succeeded" && (
          <div className="ops-table-wrapper">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Customer Name</th>
                  <th>Mobile</th>
                  <th>Created Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredApplications.map((application) => (
                  <tr key={application.applicationId}>
                    <td>#{application.applicationId}</td>
                    <td>{application.customerName || "—"}</td>
                    <td>{application.mobile || "—"}</td>
                    <td>{formatDate(application.createdAt)}</td>
                    <td>
                      <span
                        className={`ops-status status-${(
                          application.status || "unknown"
                        ).toLowerCase()}`}
                      >
                        {(application.status || "UNKNOWN").replaceAll("_", " ")}
                      </span>
                    </td>
                    <td>
                      <button
                        className="ops-view-button"
                        onClick={() =>
                          handleViewApplication(application.applicationId)
                        }
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredApplications.length === 0 && (
                  <tr>
                    <td colSpan="6" className="ops-empty">
                      No applications found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
