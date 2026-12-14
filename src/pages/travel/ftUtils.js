// Small shared helpers for the Freelance Travel (FT) screens.
export { inr, fmtDate, fmtDateTime, loadRazorpay, ADMIN_CFG, isAuthError, isForbidden } from "../mentorship/booking/bookingUtils";

/** The signed-in member's FT section inside their own dashboard. */
export const ftDashPath = (role, tab) =>
  `${role === "recruiter" ? "/recruiter-dashboard" : "/candidate-dashboard"}/travel${tab ? `?tab=${tab}` : ""}`;

const TONES = {
  draft: "muted", pending: "warning", verified: "success", rejected: "danger", suspended: "danger",
  open: "success", closed: "muted",
  requested: "warning", negotiating: "warning", agreed: "info", paid: "info", submitted: "info",
  completed: "success", disputed: "danger", declined: "muted", cancelled: "muted", refunded: "muted",
  held: "muted", eligible: "info", created: "warning", captured: "success", failed: "danger",
};

export const toneOf = (status) => TONES[status] || "muted";

export const STATUS_HELP = {
  requested: "Waiting for the Risk Professional to reply.",
  negotiating: "Terms are being discussed.",
  agreed: "Terms agreed. Both sides sign the NDA, then the client pays. VConnects holds the money safely.",
  paid: "Paid and held safely by VConnects. The Risk Professional is doing the work.",
  submitted: "Work delivered. The client is reviewing it.",
  completed: "Approved. The Risk Professional's payment is released.",
  disputed: "Under review by VConnects.",
  declined: "Declined by the Risk Professional.",
  cancelled: "Cancelled by the client.",
  refunded: "Refunded to the client.",
};

export const todayYmd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const shortRange = (a, b) => {
  const f = (s) => new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return a === b ? f(a) : `${f(a)} – ${f(b)}`;
};
