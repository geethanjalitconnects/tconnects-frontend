// Find a traveler: its own page (/travel/find), laid out like the mentor directory (/mentorship/mentors).
import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AuthContext } from "../../context/AuthContext";
import { travelApi } from "../../services/travelApi";
import FindTraveler from "./dashboard/FindTraveler";
import { ftDashPath } from "./ftUtils";
import "../mentorship/mentorship.css";
import "../mentorship/booking/booking.css";
import "./travel.css";

export default function TravelFind() {
  const { user } = useContext(AuthContext) || {};
  const navigate = useNavigate();
  const isMember = user && ["candidate", "recruiter"].includes(user.role);
  const isAdmin = user?.role === "admin";
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    travelApi.options().then(setOptions).catch(() => setError("Could not load the search. Refresh to try again."));
  }, []);

  // Back to the previous page; if this page was opened directly (new tab / shared link), go to the RFT home.
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/travel");
  };

  // Browsing is open to everyone; sending a request needs a candidate or recruiter account.
  const beforeRequest = () => {
    if (isMember) return true;
    if (isAdmin) {
      toast.error("Admin accounts can't book Risk Professionals. Use a candidate or recruiter account.");
      return false;
    }
    toast("Sign in to send a request", { icon: "🔒" });
    navigate(`/login?next=${encodeURIComponent("/travel/find")}`);
    return false;
  };

  return (
    <main className="mentorship-page mentor-directory-page">
      <section className="mentor-directory-heading">
        <button type="button" className="mentor-btn mentor-btn-outline" onClick={goBack}
          style={{ minHeight: 38, padding: "8px 16px", gap: 8, fontSize: ".85rem", marginBottom: 18 }}>
          <i className="bi bi-arrow-left" aria-hidden="true" /> Go back
        </button>
        <br />
        <span className="mentor-eyebrow">VCONNECTS · RISK FREELANCE TRAVEL</span>
        <h1>Verified professionals heading to your city.</h1>
        <p>Book a verified risk or audit professional who is already travelling there, for site visits, vendor audits, inspections and reviews.</p>
        <div className="mentor-trust-line" style={{ marginTop: 6 }}>
          <span className="mentor-check">✓</span> Payment held safely by VConnects until you approve the work
          <span style={{ margin: "0 6px" }}>·</span>
          <Link to="/travel" style={{ color: "var(--mentor-text-accent)", fontWeight: 650 }}>How RFT works</Link>
        </div>
      </section>

      <section className="ft-find-home mb-page mb-scope" aria-label="Search trips">
        {error ? (
          <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {error}</div>
        ) : !options ? (
          <div className="mb-empty"><i className="bi bi-hourglass-split" /><h3>Loading…</h3></div>
        ) : (
          <FindTraveler
            options={options}
            onSendRequest={beforeRequest}
            onRequested={(id) => navigate(`${ftDashPath(user.role, "bookings")}&open=${id}`)}
          />
        )}
      </section>

      {!user && (
        <p className="ft-note">
          Browse freely. Sign in with your candidate or recruiter account to send a request.
          New here? <Link to="/register">Create an account</Link>
        </p>
      )}
    </main>
  );
}