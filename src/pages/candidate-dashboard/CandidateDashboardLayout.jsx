// CandidateDashboardLayout.jsx
import React, { useEffect, useState } from "react";
import { mentorshipApi } from "../../services/mentorshipApi";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import "./CandidateDashboard.css";

/* Put vc-logo.png in src/assets/. Path is relative to src/pages/candidate-dashboard/ */
import vcLogo from "../../assets/vc-logo.png";

/* `icon` = Bootstrap Icons class (bootstrap-icons is already loaded in App.jsx) */
const MAIN_LINKS = [
  { to: "/candidate-dashboard/overview", label: "Overview", icon: "bi-grid-1x2" },
  { to: "/candidate-dashboard/profile", label: "Profile", icon: "bi-person" },
  { to: "/candidate-dashboard/applied-jobs", label: "Applied Jobs", icon: "bi-briefcase" },
  { to: "/candidate-dashboard/applied-internships", label: "Applied Internships", icon: "bi-journal-check" },
  { to: "/candidate-dashboard/saved-jobs", label: "Saved Jobs", icon: "bi-bookmark-heart" },
  { to: "/candidate-dashboard/saved-internships", label: "Saved Internships", icon: "bi-bookmarks" },
  { to: "/candidate-dashboard/courses", label: "Courses", icon: "bi-mortarboard" },
];

// Mentor Dashboard sections (shown in the Mentorship dropdown for approved mentors).
const MENTOR_SECTIONS = [
  { tab: "sessions", label: "Sessions" },
  { tab: "availability", label: "Availability" },
  { tab: "profile", label: "Mentor profile" },
  { tab: "earnings", label: "Earnings & payouts" },
];

// Travel dropdown: one item per tab of the Travel (FT) page.
const TRAVEL_LINKS = [
  { to: "/candidate-dashboard/travel?tab=find", label: "Find a Risk Professional", tab: "find" },
  { to: "/candidate-dashboard/travel?tab=bookings", label: "My bookings", tab: "bookings" },
  { to: "/candidate-dashboard/travel?tab=profile", label: "Risk Professional profile", tab: "profile" },
  { to: "/candidate-dashboard/travel?tab=trips", label: "My trips", tab: "trips" },
  { to: "/candidate-dashboard/travel?tab=requests", label: "Work requests", tab: "requests" },
];
const TRAVEL_TABS = TRAVEL_LINKS.map((l) => l.tab);

const FREELANCER_LINKS = [
  { to: "/candidate-dashboard/freelancer/basic-information", label: "Basic Information" },
  { to: "/candidate-dashboard/freelancer/professional-details", label: "Professional Details" },
  { to: "/candidate-dashboard/freelancer/education", label: "Education" },
  { to: "/candidate-dashboard/freelancer/availability", label: "Availability" },
  { to: "/candidate-dashboard/freelancer/payment-method", label: "Payment Method" },
  { to: "/candidate-dashboard/freelancer/social-links", label: "Social Links & Ratings" },
  { to: "/candidate-dashboard/freelancer/profile-preview", label: "Profile Preview" },
];

export default function CandidateDashboardLayout() {
  const [freelancerOpen, setFreelancerOpen] = useState(false);
  const { pathname, search } = useLocation();
  const [mentorshipOpen, setMentorshipOpen] = useState(() => /mentorship|mentor-dashboard/.test(pathname));
  const [travelOpen, setTravelOpen] = useState(() => pathname.includes("/travel"));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  // Approved (or suspended) mentors get the mentor dashboard; everyone else sees "Become a Mentor".
  const [isMentor, setIsMentor] = useState(false);

  useEffect(() => {
    let active = true;
    mentorshipApi
      .getApplication()
      .then((a) => active && setIsMentor(["approved", "suspended"].includes(a?.status)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Open the matching dropdown when the page changes (e.g. arriving from the header).
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (/mentorship|mentor-dashboard/.test(pathname)) setMentorshipOpen(true);
    if (pathname.includes("/travel")) setTravelOpen(true);
  }

  // Mentorship dropdown: approved mentors also get one item per Mentor Dashboard section.
  const MENTOR_DASH = "/candidate-dashboard/mentor-dashboard";
  const MENTORSHIP_LINKS = [
    { to: "/mentorship", label: "Find a Mentor" },
    { to: "/candidate-dashboard/my-mentorship", label: "My Mentor" },
    ...(isMentor
      ? MENTOR_SECTIONS.map((m) => ({ to: `${MENTOR_DASH}?tab=${m.tab}`, label: m.label, tab: m.tab }))
      : [{ to: "/mentorship/become-a-mentor", label: "Become a Mentor" }]),
  ];
  const onMentorDash = pathname.startsWith(MENTOR_DASH);
  const rawMentorTab = new URLSearchParams(search).get("tab");
  const mentorTab = MENTOR_SECTIONS.some((m) => m.tab === rawMentorTab) ? rawMentorTab : "sessions";
  // Items with a `tab` are active only on their own section; the others use NavLink's own matching.
  const mentorshipActive = (item, isActive) => (item.tab ? onMentorDash && item.tab === mentorTab : isActive);

  // NavLink ignores ?tab=, so work out which travel item is active ourselves.
  const onTravel = pathname.startsWith("/candidate-dashboard/travel");
  const rawTab = new URLSearchParams(search).get("tab");
  const travelTab = rawTab === "become" ? "profile" : TRAVEL_TABS.includes(rawTab) ? rawTab : "find";
  const travelActive = (item) => onTravel && item.tab === travelTab;

  const renderDropdown = (label, icon, links, open, setOpen, isItemActive) => (
    <div className={`cd-dropdown ${open ? "open" : ""}`}>
      <button className="cd-nav-link cd-dropdown-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="cd-dd-label">
          <i className={`bi ${icon} cd-nav-icon`} />
          {label}
        </span>
        <i className="bi bi-chevron-down cd-dropdown-arrow" />
      </button>
      <div className={`cd-dropdown-menu ${open ? "show" : "hide"}`}>
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              (isItemActive ? isItemActive(item, isActive) : isActive) ? "cd-dropdown-item active" : "cd-dropdown-item"
            }
            onClick={() => setSidebarOpen(false)}
          >
            {item.label}
          </NavLink>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`cd-layout ${sidebarOpen ? "sidebar-open" : ""}`}>

      {/* Mobile hamburger */}
      <button
        className="cd-hamburger"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle sidebar"
      >
        <i className="bi bi-list" />
      </button>

      {/* Overlay for mobile: click closes the sidebar */}
      {sidebarOpen && (
        <div className="cd-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      {/* SIDEBAR */}
      <aside className="cd-sidebar">
        <button
          className="cd-close"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
        >
          <i className="bi bi-x-lg" />
        </button>

        <div className="cd-sidebar-top">
          <div
            className="cd-logo"
            onClick={() => {
              navigate("/candidate-dashboard/overview");
              setSidebarOpen(false);
            }}
          >
            <img src={vcLogo} alt="" />
            <span>VConnects</span>
          </div>

          <button
            className="cd-home-btn"
            onClick={() => {
              navigate("/");
              setSidebarOpen(false);
            }}
          >
            <i className="bi bi-arrow-left" /> Back to Home
          </button>
        </div>

        <nav className="cd-nav">
          {MAIN_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? "cd-nav-link active" : "cd-nav-link"
              }
              onClick={() => setSidebarOpen(false)}
            >
              <i className={`bi ${item.icon} cd-nav-icon`} />
              {item.label}
            </NavLink>
          ))}

          {renderDropdown("Mentorship", "bi-people", MENTORSHIP_LINKS, mentorshipOpen, setMentorshipOpen, mentorshipActive)}
          {renderDropdown("Travel", "bi-airplane", TRAVEL_LINKS, travelOpen, setTravelOpen, travelActive)}

          <div className={`cd-dropdown ${freelancerOpen ? "open" : ""}`}>
            <button
              className="cd-nav-link cd-dropdown-toggle"
              onClick={() => setFreelancerOpen(!freelancerOpen)}
            >
              <span className="cd-dd-label">
                <i className="bi bi-laptop cd-nav-icon" />
                Freelancer
              </span>
              <i className="bi bi-chevron-down cd-dropdown-arrow" />
            </button>

            <div className={`cd-dropdown-menu ${freelancerOpen ? "show" : "hide"}`}>
              {FREELANCER_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    isActive ? "cd-dropdown-item active" : "cd-dropdown-item"
                  }
                  onClick={() => setSidebarOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="cd-main">
        <section className="cd-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}