// The details a user already gave in their profile, for pre-filling other forms
// (freelancer info, mentor application, traveler profile, mock interview, AI resume…).
// Forms only fill fields that are still empty, so nothing the user typed is overwritten.
import { useContext, useEffect, useState } from "react";
import api from "../config/api";
import { AuthContext } from "../context/AuthContext";

let cache = { key: null, promise: null };

/** Clear the cached details (call after the profile is saved). */
export function refreshMyDetails() {
  cache = { key: null, promise: null };
}

const YEARS = { fresher: 0, "1_year": 1, "2_years": 2, "3_years": 3, "4_plus": 4 };

async function load(role) {
  if (role === "candidate") {
    const { data } = await api.get("/api/profiles/candidate/me/");
    const exp = data.experience_level || "";
    return {
      full_name: data.user?.full_name || data.full_name || "",
      email: data.user?.email || data.email || "",
      phone: data.phone_number || "", // "+919876543210"
      location: data.location || "", // "Chennai, Tamil Nadu"
      city: (data.location || "").split(",")[0].trim(),
      experience_level: exp,
      years_experience: exp in YEARS ? YEARS[exp] : null,
      skills: Array.isArray(data.skills) ? data.skills : [],
      bio: data.bio || "",
      photo: data.profile_picture || "",
    };
  }
  if (role === "recruiter") {
    const [basic, company] = await Promise.allSettled([
      api.get("/api/profiles/recruiter/basic/"),
      api.get("/api/profiles/recruiter/company/"),
    ]);
    const b = basic.status === "fulfilled" ? basic.value.data : {};
    const c = company.status === "fulfilled" ? company.value.data : {};
    const location = c.company_location || "";
    return {
      full_name: b.user?.full_name || b.full_name || "",
      email: b.email || "",
      phone: b.phone_number || "",
      location,
      city: location.split(",")[0].trim(),
      experience_level: "", years_experience: null, skills: [], bio: "",
      photo: "",
      company_name: c.company_name || "",
      company_website: c.company_website || "",
      job_title: b.position_in_company || "",
    };
  }
  return null;
}

/** Returns the signed-in user's saved details, or null while loading / when logged out. */
export default function useMyDetails() {
  const { user } = useContext(AuthContext) || {};
  const [details, setDetails] = useState(null);
  useEffect(() => {
    if (!user?.role || !["candidate", "recruiter"].includes(user.role)) { setDetails(null); return; }
    const key = `${user.id || user.email}:${user.role}`;
    if (cache.key !== key || !cache.promise) cache = { key, promise: load(user.role).catch(() => null) };
    let alive = true;
    cache.promise.then((d) => alive && setDetails(d));
    return () => { alive = false; };
  }, [user?.id, user?.email, user?.role]);
  return details;
}
