// Find a traveler: search open trips by city, dates, skill and price, then send a work request.
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import Pagination from "../../../components/Pagination";
import usePaged from "../../mentorship/booking/usePaged";
import { travelApi } from "../../../services/travelApi";
import { apiError } from "../../../services/mentorshipApi";
import { inr, shortRange, todayYmd } from "../ftUtils";

const BLANK = { city: "", date_from: "", date_to: "", skill: "", max_rate: "", sort: "" };

function Stars({ value, count }) {
  if (!count) return <span className="mb-muted" style={{ fontSize: ".76rem" }}>New Risk Professional</span>;
  return <span className="ft-stars"><i className="bi bi-star-fill" /> {Number(value).toFixed(1)} <span className="mb-muted">({count})</span></span>;
}

function ClientDetails({ onDone }) {
  const [f, setF] = useState({ client_type: "company", company_name: "", company_website: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (f.client_type === "company" && f.company_name.trim().length < 2) return setErr("Enter your company name.");
    if (f.company_website && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(f.company_website.trim())) return setErr("Website must start with https://");
    setBusy(true);
    try {
      onDone(await travelApi.saveClient({ ...f, company_name: f.company_name.trim(), company_website: f.company_website.trim() }));
    } catch (e2) {
      setErr(apiError(e2));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="ft-form" onSubmit={save} noValidate>
      <p className="mb-muted" style={{ margin: 0 }}>One-time step: tell Risk Professionals who the work is for.</p>
      <div className="mb-seg" role="radiogroup">
        {[["company", "A company"], ["individual", "Myself (individual)"]].map(([v, l]) => (
          <button type="button" key={v} role="radio" aria-checked={f.client_type === v}
            style={f.client_type === v ? { background: "var(--mentor-tint)", color: "var(--mentor-teal-dark)" } : undefined}
            onClick={() => setF({ ...f, client_type: v })}>{l}</button>
        ))}
      </div>
      {f.client_type === "company" && (
        <div className="ft-row">
          <label className="mb-field"><span>Company name *</span><input value={f.company_name} maxLength={160} onChange={(e) => setF({ ...f, company_name: e.target.value })} /></label>
          <label className="mb-field"><span>Website</span><input value={f.company_website} maxLength={200} placeholder="https://" onChange={(e) => setF({ ...f, company_website: e.target.value })} /></label>
        </div>
      )}
      {err && <em className="ft-err">{err}</em>}
      <div className="mb-actions" style={{ justifyContent: "flex-end" }}>
        <button className="mb-btn primary" disabled={busy}>{busy ? "Saving…" : "Continue"}</button>
      </div>
    </form>
  );
}

function RequestModal({ trip, onClose, onSent }) {
  const [client, setClient] = useState(undefined);
  const [f, setF] = useState({ title: "", description: "", expected_hours: "", deadline: "", details_declared: false, payment_declared: false });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const minDeadline = trip.start_date > todayYmd() ? trip.start_date : todayYmd();

  useEffect(() => {
    travelApi.myClient().then(setClient).catch(() => setClient(null));
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (k, v) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };
  const hours = Number(f.expected_hours) || 0;

  const send = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (f.title.trim().length < 5) e.title = "Give the work a short title (5+ characters).";
    if (f.description.trim().length < 30) e.description = "Describe the work in at least 30 characters: what, where, what you need back.";
    if (!Number.isInteger(hours) || hours < 1 || hours > trip.hours_available) e.expected_hours = `Between 1 and ${trip.hours_available} hours.`;
    if (!f.deadline || f.deadline < minDeadline) e.deadline = "Deadline can't be before the Risk Professional arrives.";
    if (!f.details_declared || !f.payment_declared) e.declaration = "Please tick both RFT declarations.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const res = await travelApi.sendRequest({ trip_id: trip.id, title: f.title.trim(), description: f.description.trim(), expected_hours: hours, deadline: f.deadline,
        details_declared: f.details_declared, payment_declared: f.payment_declared });
      toast.success("Request sent. You'll be notified when the Risk Professional replies.");
      onSent(res.id);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const err = (k) => errors[k] && <em className="ft-err">{errors[k]}</em>;

  return (
    <div className="ft-modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ft-modal mb-scope" role="dialog" aria-modal="true" aria-label="Send a work request">
        <div className="ft-modal-head">
          <div>
            <span className="mb-kicker">Request · {trip.city}</span>
            <h2>{trip.traveler.name} · {shortRange(trip.start_date, trip.end_date)}</h2>
          </div>
          <button className="mb-close" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg" /></button>
        </div>

        {client === undefined ? <p className="mb-muted">Loading…</p> : !client ? (
          <ClientDetails onDone={setClient} />
        ) : (
          <form className="ft-form" onSubmit={send} noValidate>
            <label className={`mb-field${errors.title ? " invalid" : ""}`}><span>Work title *</span>
              <input value={f.title} maxLength={120} placeholder="e.g. Vendor warehouse audit" onChange={(e) => set("title", e.target.value)} />{err("title")}</label>
            <label className={`mb-field${errors.description ? " invalid" : ""}`}><span>What needs to be done *</span>
              <textarea rows={4} value={f.description} maxLength={3000} placeholder="Scope, location (area only), what the report should cover…" onChange={(e) => set("description", e.target.value)} />
              {errors.description ? err("description") : <small>Don't share phone numbers or emails here — they're unlocked after payment.</small>}</label>
            <div className="ft-row">
              <label className={`mb-field${errors.expected_hours ? " invalid" : ""}`}><span>Expected hours *</span>
                <input type="number" min={1} max={trip.hours_available} value={f.expected_hours} onChange={(e) => set("expected_hours", e.target.value)} />
                {errors.expected_hours ? err("expected_hours") : <small>Up to {trip.hours_available} h on this trip</small>}</label>
              <label className={`mb-field${errors.deadline ? " invalid" : ""}`}><span>Deadline *</span>
                <input type="date" min={minDeadline} value={f.deadline} onChange={(e) => set("deadline", e.target.value)} />{err("deadline")}</label>
            </div>
            <div className="ft-money mb-panel" style={{ margin: 0 }}>
              <span>{hours || 0} h × {inr(trip.hourly_rate)}</span><b>{inr(hours * trip.hourly_rate)}</b>
              <span className="mb-muted" style={{ gridColumn: "1 / -1" }}>Estimate. The Risk Professional may propose different terms. You pay only after both agree and sign the NDA; VConnects holds the money safely until you approve the work.</span>
            </div>
            <p style={{ margin: "6px 0 0", fontWeight: 700, fontSize: ".82rem", letterSpacing: ".04em", textTransform: "uppercase", color: "var(--mentor-teal-dark, #0A7FA3)" }}><i className="bi bi-patch-check" /> RFT client declaration</p>
            <label className="ft-check">
              <input type="checkbox" checked={f.details_declared} onChange={(e) => set("details_declared", e.target.checked) || setErrors((x) => ({ ...x, declaration: undefined }))} />
              <span>I confirm that the work requirements, assignment details, location, and schedule provided by me are accurate and genuine.</span>
            </label>
            <label className="ft-check">
              <input type="checkbox" checked={f.payment_declared} onChange={(e) => set("payment_declared", e.target.checked) || setErrors((x) => ({ ...x, declaration: undefined }))} />
              <span>I agree to make the agreed payment and provide the necessary information and cooperation to help the Risk Professional complete the assigned work.</span>
            </label>
            {err("declaration")}
            <div className="mb-actions" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="mb-btn" onClick={onClose}>Cancel</button>
              <button className="mb-btn primary" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * onSendRequest(trip) is optional. When given (e.g. on the public /travel page) it decides whether the
 * request form may open: return true to open it, false to stop (e.g. after sending the user to login).
 */
export default function FindTraveler({ options, onRequested, onSendRequest }) {
  const [draft, setDraft] = useState(BLANK);
  const [filters, setFilters] = useState(BLANK);
  const [picked, setPicked] = useState(null);
  const closePicker = useCallback(() => setPicked(null), []);
  const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ""));
  const list = usePaged((p) => travelApi.searchTrips(p), clean, JSON.stringify(clean));

  const apply = (e) => { e.preventDefault(); setFilters(draft); };
  const reset = () => { setDraft(BLANK); setFilters(BLANK); };
  const d = (k) => (e) => setDraft((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div>
      <form className="ft-filters" onSubmit={apply}>
        <label>City<input type="search" value={draft.city} placeholder="Where do you need work done?" onChange={d("city")} /></label>
        <label>From<input type="date" value={draft.date_from} onChange={d("date_from")} /></label>
        <label>To<input type="date" value={draft.date_to} min={draft.date_from || undefined} onChange={d("date_to")} /></label>
        <label>Skill<select value={draft.skill} onChange={d("skill")}>
          <option value="">Any skill</option>
          {options.skills.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select></label>
        <label>Max ₹/hour<input type="number" min={0} value={draft.max_rate} onChange={d("max_rate")} /></label>
        <button className="mb-btn primary"><i className="bi bi-search" /> Search</button>
      </form>

      <div className="mb-toolbar" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <span className="mb-muted">{list.loading ? "Searching…" : `${list.count} trip${list.count === 1 ? "" : "s"} found`}
          {Object.keys(clean).length > 0 && <> · <button className="mb-link-btn" onClick={reset}>Clear filters</button></>}</span>
        <select value={filters.sort} onChange={(e) => { setDraft((s) => ({ ...s, sort: e.target.value })); setFilters((s) => ({ ...s, sort: e.target.value })); }}>
          <option value="">Soonest first</option>
          <option value="rate">Lowest rate</option>
          <option value="rating">Top rated</option>
        </select>
      </div>

      {list.error && <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {list.error}</div>}
      {!list.loading && !list.rows.length && !list.error && (
        <div className="mb-empty"><i className="bi bi-geo-alt" /><h3>No Risk Professionals match yet</h3><p>Try another city or wider dates. New trips are posted every week.</p></div>
      )}

      <div className="mb-list">
        {list.rows.map((t) => (
          <article className="ft-trip" key={t.id}>
            <div>
              <h3>{t.traveler.name} {t.traveler.verified && <span className="ft-verified"><i className="bi bi-patch-check-fill" /> Verified</span>} <Stars value={t.traveler.rating} count={t.traveler.rating_count} /></h3>
              <p style={{ color: "var(--mentor-ink)" }}>{t.traveler.headline}</p>
              <div className="ft-trip-where">
                <span><i className="bi bi-geo-alt-fill" />{t.city}</span>
                <span><i className="bi bi-calendar3" />{shortRange(t.start_date, t.end_date)}</span>
                <span><i className="bi bi-clock" />{t.hours_available} h free</span>
                <span><i className="bi bi-briefcase" />{t.traveler.years_experience} yrs exp.</span>
              </div>
              {t.availability_note && <p>{t.availability_note}</p>}
              <div className="ft-tags">
                {t.traveler.qualifications.map((q) => <span className="ft-tag q" key={q}>{q}</span>)}
                {t.skills.map((s) => <span className="ft-tag" key={s.key}>{s.label}</span>)}
              </div>
            </div>
            <div className="ft-trip-side">
              <div className="ft-rate"><b>{inr(t.hourly_rate)}</b><small>/hour</small></div>
              <button className="mb-btn primary" onClick={() => (!onSendRequest || onSendRequest(t)) && setPicked(t)}>Send request</button>
            </div>
          </article>
        ))}
      </div>
      <Pagination currentPage={list.page} totalPages={list.totalPages} onPageChange={list.setPage} />

      {picked && <RequestModal trip={picked} onClose={closePicker} onSent={(id) => { setPicked(null); onRequested(id); }} />}
    </div>
  );
}
