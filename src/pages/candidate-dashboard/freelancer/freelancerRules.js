// Shared rules for the freelancer profile pages (the backend checks the same ones).
export const BIO_MAX_WORDS = 100;
export const PHOTO_MAX_MB = 2;
export const UPI_RE = /^[\w.-]{2,64}@[A-Za-z]{2,32}$/;
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ACCOUNT_RE = /^\d{9,18}$/;

export const wordCount = (t) => (String(t || "").trim() ? String(t).trim().split(/\s+/).length : 0);
export const tenDigits = (v) => String(v || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(-10);
export const validMobile = (ten) => /^[6-9]\d{9}$/.test(ten);
export const isLinkedIn = (url) => {
  try {
    const h = new URL(String(url).trim()).hostname.toLowerCase();
    return h === "linkedin.com" || h.endsWith(".linkedin.com");
  } catch {
    return false;
  }
};
export const isUrl = (url) => {
  try {
    const u = new URL(String(url).trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};
export const languagesToText = (v) => (Array.isArray(v) ? v.join(", ") : String(v || ""));
export const textToLanguages = (t) => {
  const seen = new Set();
  return String(t || "").split(/[,\n]/).map((s) => s.trim()).filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
};
/** First error message from a DRF error response. */
export const apiMessage = (err, fallback) => {
  const d = err?.response?.data;
  if (!d) return fallback;
  if (typeof d === "string") return fallback;
  if (d.error) return d.error;
  const first = Object.values(d)[0];
  return (Array.isArray(first) ? first[0] : typeof first === "string" ? first : null) || fallback;
};
export const fieldErrors = (err) => {
  const d = err?.response?.data;
  if (!d || typeof d !== "object") return {};
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
};
