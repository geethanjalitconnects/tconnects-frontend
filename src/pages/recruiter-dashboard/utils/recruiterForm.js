// Shared rules for the recruiter dashboard forms: every field is required.
// The backend checks the same rules, so nothing incomplete can be saved.

export const JOB_CATEGORIES = [
  "Risk Management", "Credit Risk", "Market Risk", "Operational Risk", "Fraud Risk", "Compliance & GRC",
  "Audit & Analytics", "Cybersecurity & IT Risk", "Finance & Banking", "Insurance", "Enterprise Risk Management",
  "Third Party Risk Management", "Model Risk Management", "Data Privacy & Technology Risk", "Other",
];

// Same choices candidates pick on their profile.
export const EXPERIENCE_OPTIONS = ["Fresher", "1 Year", "2 Years", "3 Years", "4+ Years"];

export const JOB_TYPES = [
  ["full_time", "Full-Time"], ["part_time", "Part-Time"], ["contract", "Contract"], ["remote", "Remote"], ["hybrid", "Hybrid"],
];
export const INTERNSHIP_MODES = [["remote", "Remote"], ["hybrid", "Hybrid"], ["full_time", "Full-Time"], ["part_time", "Part-Time"]];

export const COMPANY_SIZES = ["1–10 employees", "11–50 employees", "51–200 employees", "201–500 employees", "501–1,000 employees", "1,000+ employees"];

/** "+91 98765 43210" / "919876543210" → "9876543210" (the 10 digits after +91). */
export const tenDigits = (v) => {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  return d.slice(-10);
};
export const validMobile = (d) => /^[6-9]\d{9}$/.test(d);
export const isUrl = (v) => /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(String(v || "").trim());
export const isLinkedIn = (v) => /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/.+/i.test(String(v || "").trim());
export const today = () => new Date().toISOString().split("T")[0];
export const blank = (v) => (Array.isArray(v) ? v.length === 0 : !String(v ?? "").trim());

/** Turn a DRF error response into { field: "message" } plus one summary line. */
export function serverErrors(err, fieldMap = {}) {
  const data = err?.response?.data;
  const out = {};
  if (data && typeof data === "object" && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data)) {
      const msg = Array.isArray(v) ? v.join(" ") : typeof v === "string" ? v : "";
      if (msg) out[fieldMap[k] || k] = msg;
    }
  }
  const first = Object.values(out)[0];
  const summary = first || (typeof data === "string" && data.length < 200 ? data : "") || data?.detail || "Something went wrong. Please try again.";
  return { fields: out, summary };
}

/** Scroll to the first field with an error (fields carry id="rf-<name>"). */
export function focusFirstError(errors) {
  const key = Object.keys(errors)[0];
  if (!key) return;
  const el = document.getElementById(`rf-${key}`);
  if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.focus?.({ preventScroll: true }); }
}
