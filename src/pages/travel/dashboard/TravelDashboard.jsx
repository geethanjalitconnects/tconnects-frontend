// "Travel (FT)" section inside the Candidate and Recruiter dashboards.
// Client side: Find a traveler, My bookings. Traveler side: Traveler profile, My trips, Work requests.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { travelApi } from "../../../services/travelApi";
import FindTraveler from "./FindTraveler";
import BecomeTraveler from "./BecomeTraveler";
import MyTrips from "./MyTrips";
import EngagementList from "./EngagementList";
import "../../mentorship/booking/booking.css";
import "../travel.css";

// Tabs are chosen from the "Travel" dropdown in the dashboard sidebar (?tab=...).
const TABS = {
  find: { label: "Find a Risk Professional", help: "Book verified professionals who are already travelling to your city." },
  bookings: { label: "My bookings", help: "Requests you've sent to Risk Professionals and work in progress." },
  profile: { label: "Risk Professional profile", help: "Your verified Risk Professional details. Needed before you can post trips." },
  trips: { label: "My trips", help: "Post where you are going next and manage your open trips." },
  requests: { label: "Work requests", help: "Requests from clients for your trips." },
};
const ALL = Object.keys(TABS);

export default function TravelDashboard() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const tab = raw === "become" ? "profile" : ALL.includes(raw) ? raw : "find";
  const openId = Number(params.get("open")) || null;

  const [profile, setProfile] = useState(undefined); // undefined = loading, null = none yet
  const [options, setOptions] = useState(null);
  const [loadError, setLoadError] = useState("");

  const refreshProfile = useCallback(() => travelApi.myTraveler().then(setProfile).catch(() => setProfile(null)), []);

  useEffect(() => {
    travelApi.options().then(setOptions).catch(() => setLoadError("Could not load FT options. Refresh to try again."));
    refreshProfile();
  }, [refreshProfile]);

  const go = (key, extra = {}) => setParams({ tab: key, ...extra });
  const verified = profile?.status === "verified";
  const current = TABS[tab];

  return (
    <div className="mb-page">
      <div className="mb-page-head">
        <div>
          <span className="mb-kicker">Freelance Travel · RFT</span>
          <h1>{current.label}</h1>
          <p>{current.help}</p>
        </div>
        {profile && (
          <span className={`mb-badge tone-${verified ? "success" : profile.status === "pending" ? "warning" : "muted"}`}>
            Risk Professional: {profile.status_label}
          </span>
        )}
      </div>

      {loadError && <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {loadError}</div>}

      {!options || profile === undefined ? (
        <div className="mb-empty"><i className="bi bi-hourglass-split" /><h3>Loading…</h3></div>
      ) : (
        <>
          {tab === "find" && <FindTraveler options={options} onRequested={(id) => go("bookings", { open: id })} />}
          {tab === "bookings" && <EngagementList role="client" openId={openId} onOpenChange={(id) => go("bookings", id ? { open: id } : {})} />}
          {tab === "profile" && <BecomeTraveler options={options} profile={profile} onSaved={setProfile} onPostTrip={() => go("trips")} />}
          {tab === "trips" && <MyTrips options={options} profile={profile} onBecome={() => go("profile")} onRequests={() => go("requests")} />}
          {tab === "requests" && <EngagementList role="traveler" openId={openId} onOpenChange={(id) => go("requests", id ? { open: id } : {})} />}
        </>
      )}
    </div>
  );
}
