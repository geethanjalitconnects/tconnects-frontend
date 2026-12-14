// Public landing page for Freelance Travel (FT): header button "FT" opens this page.
import { useContext, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { ftDashPath } from "./ftUtils";
import "../mentorship/mentorship.css";
import "../mentorship/booking/booking.css";
import "./travel.css";

const TRUST = [
  ["patch-check", "Verified professionals", "Qualifications and proof checked by VConnects."],
  ["safe", "Held safely by VConnects", "Money is held until the client approves the work."],
  ["file-earmark-lock", "Digital NDA", "Both sides sign before any work starts."],
  ["chat-square-dots", "Contacts protected", "Phone and email stay hidden until booking."],
];

const STEPS = [
  ["Get verified", "Risk Professionals add qualifications (CIA, CISA, FRM…), experience and proof. Clients add their details."],
  ["Post a trip", "Destination city, dates, hours free, skills and hourly rate, with the RFT Risk Professional declaration."],
  ["Search by city", "Clients filter trips by city, dates, skill and price."],
  ["Request & agree", "Send the work, hours and deadline. The Risk Professional accepts, declines or proposes new terms."],
  ["Sign & pay", "Both sign the NDA, then the client pays. VConnects holds the money safely."],
  ["Deliver, approve, rate", "Report uploaded, client approves, payment released. Both sides rate each other."],
];

// The mentorship button styles (mentor-btn) read these colours; mentorship.css only sets them inside
// .mentorship-page, so the RFT home sets them here too (without them the buttons render blank).
const MENTOR_VARS = {
  "--mentor-deep": "#063d56",
  "--mentor-teal-dark": "#0a5c7a",
  "--mentor-teal": "#0891b2",
  "--mentor-soft": "#f4fafc",
  "--mentor-gradient": "linear-gradient(135deg, #0a5c7a 0%, #0aa3c6 55%, #14d8ea 100%)",
};

export default function TravelHome() {
  const { user } = useContext(AuthContext) || {};
  const navigate = useNavigate();
  const isMember = user && ["candidate", "recruiter"].includes(user.role);
  const isAdmin = user?.role === "admin";

  // "Find a traveler" has its own page now (/travel/find). Old links to /travel?tab=find still work.
  const [params] = useSearchParams();
  useEffect(() => {
    if (params.get("tab") === "find") navigate("/travel/find", { replace: true });
  }, [params, navigate]);
  const openFind = () => navigate("/travel/find");

  const becomeTraveler = () => {
    if (isMember) navigate(ftDashPath(user.role, "profile"));
    else navigate(`/login?next=${encodeURIComponent("/travel")}`);
  };

  return (
    <main className="ft-home-main" style={MENTOR_VARS}>
      <div className="ft-home">
      <section className="ft-hero">
        <span className="ft-eyebrow">VConnects · Freelance Travel (RFT)</span>
        <h1>Need a risk expert in another city? <span>Find one who's already there.</span></h1>
        <p>
          Browse verified risk management professionals travelling to your city, compare their skills, and hire the
          right one for your work.
        </p>
      </section>

      {isAdmin ? (
        <div className="mb-alert info" style={{ maxWidth: 640, margin: "0 auto" }}>
          <i className="bi bi-shield-check" />
          <span>
            You're signed in as an admin. Manage Risk Professional verification, disputes and payouts in{" "}
            <Link to="/admin-dashboard/travel">FT admin</Link>.
          </span>
        </div>
      ) : (
        <>
          <div className="mentor-hero-actions" style={{ justifyContent: "center", margin: "6px 0 22px" }}>
            <button type="button" className="mentor-btn mentor-btn-primary" onClick={openFind}>Find a Risk Professional <span aria-hidden="true">→</span></button>
            <button type="button" className="mentor-btn mentor-btn-outline" onClick={becomeTraveler}>Become a Risk Professional</button>
          </div>
          {!user && (
            <p className="ft-note">
              Browse Risk Professionals freely. Sign in with your candidate or recruiter account to send a request or become a Risk Professional.
              New here? <Link to="/register">Create an account</Link>
            </p>
          )}
        </>
      )}

      <section className="ft-trust">
        {TRUST.map(([icon, title, text]) => (
          <div key={title}>
            <i className={`bi bi-${icon}`} aria-hidden="true" />
            <p style={{ margin: 0 }}><b>{title}</b><span>{text}</span></p>
          </div>
        ))}
      </section>

      <section className="ft-steps-wrap">
        <span className="ft-eyebrow">How it works</span>
        <h2>From trip to approved report</h2>
        <ol className="ft-steps">
          {STEPS.map(([title, text]) => (
            <li key={title}><b>{title}</b>{text}</li>
          ))}
        </ol>
      </section>
      </div>
    </main>
  );
}