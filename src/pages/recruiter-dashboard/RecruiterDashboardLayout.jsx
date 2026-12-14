// RecruiterDashboardLayout.jsx
import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import "./RecruiterDashboard.css";
import { mentorshipApi } from "../../services/mentorshipApi";

const PROFILE_LINKS = [
  { to: "/recruiter-dashboard/profile/basic-info", label: "Basic Information" },
  { to: "/recruiter-dashboard/profile/company-profile", label: "Company Profile" },
];

const JOB_LINKS = [
  { to: "/recruiter-dashboard/jobs/post-job", label: "Post Job" },
  { to: "/recruiter-dashboard/jobs/post-internship", label: "Post Internship" },
  { to: "/recruiter-dashboard/jobs/manage-jobs", label: "Manage Jobs" },
  { to: "/recruiter-dashboard/jobs/manage-internships", label: "Manage Internships" },
];

const APPLICATION_LINKS = [
  { to: "/recruiter-dashboard/applications/jobs", label: "Job Applications" },
  { to: "/recruiter-dashboard/applications/internships", label: "Internship Applications" },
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
  { to: "/recruiter-dashboard/travel?tab=find", label: "Find a Risk Professional", tab: "find" },
  { to: "/recruiter-dashboard/travel?tab=bookings", label: "My bookings", tab: "bookings" },
  { to: "/recruiter-dashboard/travel?tab=profile", label: "Risk Professional profile", tab: "profile" },
  { to: "/recruiter-dashboard/travel?tab=trips", label: "My trips", tab: "trips" },
  { to: "/recruiter-dashboard/travel?tab=requests", label: "Work requests", tab: "requests" },
];
const TRAVEL_TABS = TRAVEL_LINKS.map((l) => l.tab);

export default function RecruiterDashboardLayout() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  const [openProfile, setOpenProfile] = useState(() => pathname.includes("/profile/"));
  const [openJobs, setOpenJobs] = useState(() => pathname.includes("/jobs/"));
  const [openApplications, setOpenApplications] = useState(() => pathname.includes("/applications/"));
  const [openMentorship, setOpenMentorship] = useState(() => /mentorship|mentor-dashboard/.test(pathname));
  const [openTravel, setOpenTravel] = useState(() => pathname.includes("/travel"));
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Keep the dropdown of the current page open
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (pathname.includes("/profile/")) setOpenProfile(true);
    if (pathname.includes("/jobs/")) setOpenJobs(true);
    if (pathname.includes("/applications/")) setOpenApplications(true);
    if (/mentorship|mentor-dashboard/.test(pathname)) setOpenMentorship(true);
    if (pathname.includes("/travel")) setOpenTravel(true);
  }

  const closeSidebar = () => setSidebarOpen(false);

  // Recruiters can mentor too: approved (or suspended) mentors see the mentor dashboard link.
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

  // Mentorship dropdown: approved mentors also get one item per Mentor Dashboard section.
  const MENTOR_DASH = "/recruiter-dashboard/mentor-dashboard";
  const MENTORSHIP_LINKS = [
    { to: "/mentorship", label: "Find a Mentor" },
    { to: "/recruiter-dashboard/my-mentorship", label: "My Mentor" },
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
  const onTravel = pathname.startsWith("/recruiter-dashboard/travel");
  const rawTab = new URLSearchParams(search).get("tab");
  const travelTab = rawTab === "become" ? "profile" : TRAVEL_TABS.includes(rawTab) ? rawTab : "find";
  const travelActive = (item) => onTravel && item.tab === travelTab;

  const renderDropdown = (label, links, open, setOpen, isItemActive) => (
    <div className={`rd-dropdown ${open ? "open" : ""}`}>
      <button
        className="rd-nav-link rd-dropdown-toggle"
        onClick={() => setOpen(!open)}
      >
        {label}
        <span className="rd-dropdown-arrow">▼</span>
      </button>

      <div className={`rd-dropdown-menu ${open ? "show" : ""}`}>
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              (isItemActive ? isItemActive(item, isActive) : isActive) ? "rd-dropdown-item active" : "rd-dropdown-item"
            }
            onClick={closeSidebar}
          >
            {item.label}
          </NavLink>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`rd-layout ${sidebarOpen ? "sidebar-open" : ""}`}>
      {/* Mobile hamburger */}
      <button
        className="rd-hamburger"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle sidebar"
      >
        ☰
      </button>

      {/* Mobile overlay - click closes sidebar */}
      {sidebarOpen && <div className="rd-sidebar-overlay" onClick={closeSidebar} />}

      {/* SIDEBAR */}
      <aside className="rd-sidebar">
        <div className="rd-sidebar-top">
          <div
            className="rd-logo"
            onClick={() => {
              navigate("/recruiter-dashboard/overview");
              closeSidebar();
            }}
          >
            VConnects
          </div>

          <button
            className="rd-home-btn"
            onClick={() => {
              navigate("/");
              closeSidebar();
            }}
          >
            ← Back to Home
          </button>
        </div>

        <nav className="rd-nav">
          <NavLink
            to="/recruiter-dashboard/overview"
            className={({ isActive }) =>
              isActive ? "rd-nav-link active" : "rd-nav-link"
            }
            onClick={closeSidebar}
          >
            Overview
          </NavLink>

          {renderDropdown("Profile", PROFILE_LINKS, openProfile, setOpenProfile)}
          {renderDropdown("Jobs", JOB_LINKS, openJobs, setOpenJobs)}
          {renderDropdown(
            "Applications",
            APPLICATION_LINKS,
            openApplications,
            setOpenApplications
          )}

          {renderDropdown("Mentorship", MENTORSHIP_LINKS, openMentorship, setOpenMentorship, mentorshipActive)}
          {renderDropdown("Travel", TRAVEL_LINKS, openTravel, setOpenTravel, travelActive)}
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="rd-main">
        <section className="rd-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}