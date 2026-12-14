// My trips: post a trip (verified travelers only) and manage posted trips.
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { travelApi } from "../../../services/travelApi";
import { apiError } from "../../../services/mentorshipApi";
import { inr, shortRange, todayYmd, toneOf } from "../ftUtils";
import { confirmDialog } from "../../../components/ConfirmDialog";

const empty = (expertise = []) => ({
  city: "", start_date: "", end_date: "", hours_available: "", availability_note: "",
  skills: expertise.slice(0, 6), hourly_rate: "", no_conflict_declared: false, employer_permits_declared: false,
});

const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function TripForm({ options, profile, onCreated, onCancel }) {
  const [f, setF] = useState(() => empty(profile.expertise_keys));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const today = todayYmd();
  const set = (k, v) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined, declaration: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!/^[A-Za-z .'-]{2,80}$/.test(f.city.trim())) e.city = "Enter the destination city (letters only).";
    if (!f.start_date || f.start_date < today) e.start_date = "Choose a start date from today.";
    if (!f.end_date || f.end_date < f.start_date) e.end_date = "End date must be on or after the start date.";
    else if (f.start_date && f.end_date > addDays(f.start_date, options.max_trip_days - 1)) e.end_date = `A trip can be up to ${options.max_trip_days} days.`;
    const h = Number(f.hours_available);
    if (!Number.isInteger(h) || h < 1 || h > 300) e.hours_available = "Hours you can work: 1 to 300.";
    if (!f.skills.length) e.skills = "Choose at least one skill.";
    const r = Number(f.hourly_rate);
    if (!Number.isInteger(r) || r < options.min_hourly_rate || r > options.max_hourly_rate)
      e.hourly_rate = `Rate between ${inr(options.min_hourly_rate)} and ${inr(options.max_hourly_rate)} per hour.`;
    if (!f.no_conflict_declared || !f.employer_permits_declared) e.declaration = "Please tick both RFT declarations.";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await travelApi.createTrip({
        ...f, city: f.city.trim(), availability_note: f.availability_note.trim(),
        hours_available: Number(f.hours_available), hourly_rate: Number(f.hourly_rate),
      });
      toast.success("Trip posted. Clients in that city can now find you.");
      onCreated();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const err = (k) => errors[k] && <em className="ft-err">{errors[k]}</em>;
  const share = f.hourly_rate ? Math.round(Number(f.hourly_rate) * (100 - options.commission_pct)) / 100 : 0;

  return (
    <form className="mb-panel ft-form" onSubmit={submit} noValidate>
      <div>
        <h3>Post a trip</h3>
        <p className="mb-muted" style={{ margin: 0 }}>Where you're going, when, and how many hours you can give to local work.</p>
      </div>
      <div className="ft-row">
        <label className={`mb-field${errors.city ? " invalid" : ""}`}><span>Destination city *</span>
          <input value={f.city} maxLength={80} placeholder="e.g. Mumbai" onChange={(e) => set("city", e.target.value)} />{err("city")}</label>
        <label className={`mb-field${errors.start_date ? " invalid" : ""}`}><span>From *</span>
          <input type="date" min={today} value={f.start_date} onChange={(e) => set("start_date", e.target.value)} />{err("start_date")}</label>
        <label className={`mb-field${errors.end_date ? " invalid" : ""}`}><span>To *</span>
          <input type="date" min={f.start_date || today} value={f.end_date} onChange={(e) => set("end_date", e.target.value)} />{err("end_date")}</label>
      </div>
      <div className="ft-row">
        <label className={`mb-field${errors.hours_available ? " invalid" : ""}`}><span>Hours available *</span>
          <input type="number" min={1} max={300} value={f.hours_available} onChange={(e) => set("hours_available", e.target.value)} />{err("hours_available")}</label>
        <label className={`mb-field${errors.hourly_rate ? " invalid" : ""}`}><span>Hourly rate (₹) *</span>
          <input type="number" min={options.min_hourly_rate} max={options.max_hourly_rate} value={f.hourly_rate} onChange={(e) => set("hourly_rate", e.target.value)} />
          {errors.hourly_rate ? err("hourly_rate") : share > 0 && <small>You receive {inr(share)}/h after the {options.commission_pct}% platform fee.</small>}</label>
        <label className="mb-field"><span>When you're free</span>
          <input value={f.availability_note} maxLength={160} placeholder="e.g. Evenings, full day Saturday" onChange={(e) => set("availability_note", e.target.value)} /></label>
      </div>
      <div className={`mb-field${errors.skills ? " invalid" : ""}`}>
        <span>Skills offered on this trip *</span>
        <div className="ft-chips">
          {options.skills.map((s) => {
            const on = f.skills.includes(s.value);
            return (
              <button type="button" key={s.value} className={`ft-chip${on ? " on" : ""}`} aria-pressed={on} disabled={!on && f.skills.length >= 6}
                onClick={() => set("skills", on ? f.skills.filter((x) => x !== s.value) : [...f.skills, s.value])}>{s.label}</button>
            );
          })}
        </div>
        {err("skills")}
      </div>
      <p style={{ margin: "6px 0 0", fontWeight: 700, fontSize: ".82rem", letterSpacing: ".04em", textTransform: "uppercase", color: "var(--mentor-teal-dark, #0A7FA3)" }}><i className="bi bi-patch-check" /> RFT Risk Professional declaration</p>
      <label className="ft-check">
        <input type="checkbox" checked={f.no_conflict_declared} onChange={(e) => set("no_conflict_declared", e.target.checked)} />
        <span>I confirm that my profile details, professional skills, experience, and availability are accurate and genuine.</span>
      </label>
      <label className="ft-check">
        <input type="checkbox" checked={f.employer_permits_declared} onChange={(e) => set("employer_permits_declared", e.target.checked)} />
        <span>I agree to complete the accepted assignment professionally, maintain the confidentiality of the client's information, and follow the mutually agreed schedule and responsibilities.</span>
      </label>
      {err("declaration")}
      <div className="mb-actions" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="mb-btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="mb-btn primary" disabled={busy}>{busy ? "Posting…" : "Post trip"}</button>
      </div>
    </form>
  );
}

// Sorting for "My trips". "Active first" keeps open, upcoming trips on top, then closed, then ended.
const SORTS = {
  active: { label: "Active first", cmp: (a, b) => rank(a) - rank(b) || a.start_date.localeCompare(b.start_date) },
  soonest: { label: "Trip date: soonest", cmp: (a, b) => a.start_date.localeCompare(b.start_date) },
  latest: { label: "Trip date: latest", cmp: (a, b) => b.start_date.localeCompare(a.start_date) },
  newest: { label: "Recently posted", cmp: (a, b) => (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id },
  requests: { label: "Most requests", cmp: (a, b) => (b.requests || 0) - (a.requests || 0) },
  rate_high: { label: "Rate: high to low", cmp: (a, b) => Number(b.hourly_rate) - Number(a.hourly_rate) },
  rate_low: { label: "Rate: low to high", cmp: (a, b) => Number(a.hourly_rate) - Number(b.hourly_rate) },
  city: { label: "City (A–Z)", cmp: (a, b) => a.city.localeCompare(b.city) },
};
const rank = (t) => (t.is_past ? 2 : t.status === "open" ? 0 : 1);
const SORT_KEY = "vc_mytrips_sort";
const savedSort = () => {
  try {
    const v = localStorage.getItem(SORT_KEY);
    return SORTS[v] ? v : "active";
  } catch {
    return "active";
  }
};

export default function MyTrips({ options, profile, onBecome, onRequests }) {
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [sort, setSort] = useState(savedSort);
  const sorted = useMemo(() => (trips ? [...trips].sort(SORTS[sort].cmp) : []), [trips, sort]);
  const changeSort = (v) => {
    setSort(v);
    try { localStorage.setItem(SORT_KEY, v); } catch { /* private mode: just don't remember */ }
  };
  const verified = profile?.status === "verified";

  const load = useCallback(() => {
    travelApi.myTrips().then(setTrips).catch((e) => setError(apiError(e)));
  }, []);
  useEffect(() => { if (verified) load(); }, [verified, load]);

  if (!verified) {
    return (
      <div className="mb-empty">
        <i className="bi bi-patch-question" />
        <h3>{profile?.status === "pending" ? "Your verification is in progress" : "Get verified to post trips"}</h3>
        <p>Only verified Risk Professionals can post trips and receive work requests.</p>
        {profile?.status !== "pending" && <button className="mb-btn primary" onClick={onBecome}>Become a Risk Professional</button>}
      </div>
    );
  }

  const close = async (t) => {
    if (!(await confirmDialog({ title: `Close your ${t.city} trip?`, message: "Clients won't be able to send new requests. Bookings already in progress continue as normal.", confirmText: "Close trip", danger: true }))) return;
    try {
      await travelApi.closeTrip(t.id);
      load();
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  return (
    <div>
      {adding ? (
        <TripForm options={options} profile={profile} onCancel={() => setAdding(false)} onCreated={() => { setAdding(false); load(); }} />
      ) : (
        <div className="mb-toolbar" style={{ justifyContent: "space-between" }}>
          <span className="mb-muted">Trips you've posted. Clients see open trips until the end date.</span>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {trips?.length > 1 && (
              <label className="mb-muted" style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
                <i className="bi bi-sort-down" aria-hidden="true" /> Sort
                <select value={sort} onChange={(e) => changeSort(e.target.value)} aria-label="Sort my trips">
                  {Object.entries(SORTS).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}
                </select>
              </label>
            )}
            <button className="mb-btn primary" onClick={() => setAdding(true)}><i className="bi bi-plus-lg" /> Post a trip</button>
          </div>
        </div>
      )}

      {error && <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {error}</div>}
      {trips && !trips.length && !adding && (
        <div className="mb-empty"><i className="bi bi-airplane" /><h3>No trips yet</h3><p>Post your next trip so clients in that city can book you.</p></div>
      )}
      <div className="mb-list">
        {sorted.map((t) => (
          <div className="ft-trip" key={t.id}>
            <div>
              <h3>{t.city} <span className={`mb-badge tone-${t.is_past ? "muted" : toneOf(t.status)}`}>{t.is_past ? "Ended" : t.status === "open" ? "Open" : "Closed"}</span></h3>
              <div className="ft-trip-where">
                <span><i className="bi bi-calendar3" />{shortRange(t.start_date, t.end_date)} · {t.days} day{t.days > 1 ? "s" : ""}</span>
                <span><i className="bi bi-clock" />{t.hours_available} h available</span>
              </div>
              {t.availability_note && <p>{t.availability_note}</p>}
              <div className="ft-tags">{t.skills.map((s) => <span className="ft-tag" key={s.key}>{s.label}</span>)}</div>
            </div>
            <div className="ft-trip-side">
              <div className="ft-rate"><b>{inr(t.hourly_rate)}</b><small>/hour</small></div>
              <div className="mb-actions">
                {t.requests > 0 && <button className="mb-btn" onClick={onRequests}><i className="bi bi-inbox" /> {t.requests} request{t.requests > 1 ? "s" : ""}</button>}
                {t.status === "open" && !t.is_past && <button className="mb-btn danger" onClick={() => close(t)}>Close</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}