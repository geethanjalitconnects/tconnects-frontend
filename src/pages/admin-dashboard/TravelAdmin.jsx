// Admin: Freelance Travel (FT) — traveler verification, bookings & disputes, traveler payouts.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { travelApi } from "../../services/travelApi";
import { apiError } from "../../services/mentorshipApi";
import Pagination from "../../components/Pagination";
import usePaged from "../mentorship/booking/usePaged";
import { ADMIN_CFG, fmtDate, fmtDateTime, inr, toneOf } from "../travel/ftUtils";
import { AdminGate, AdminNav } from "./AdminShell";
import "../mentorship/booking/booking.css";
import "../travel/travel.css";
import { confirmDialog } from "../../components/ConfirmDialog";

const A = travelApi.admin;
const TABS = [
  { key: "travelers", label: "Risk Professional verification", icon: "bi-patch-check" },
  { key: "bookings", label: "Bookings & disputes", icon: "bi-briefcase" },
  { key: "payouts", label: "Risk Professional payouts", icon: "bi-wallet2" },
];
const Badge = ({ s, label }) => <span className={`mb-badge tone-${toneOf(s)}`}>{label || String(s).replace(/^./, (c) => c.toUpperCase())}</span>;

function useGate(list, onAuth) {
  useEffect(() => {
    if (list.errorStatus === 401 || list.errorStatus === 403) onAuth(list.errorStatus);
  }, [list.errorStatus, onAuth]);
}

function Summary({ onAuth }) {
  const [s, setS] = useState(null);
  useEffect(() => {
    A.summary(ADMIN_CFG).then(setS).catch((e) => onAuth(e?.response?.status));
  }, [onAuth]);
  if (!s) return null;
  return (
    <div className="mb-stats">
      <div className="mb-stat"><span>Awaiting verification</span><b>{s.pending_travelers}</b><small>{s.verified_travelers} verified</small></div>
      <div className="mb-stat"><span>Open disputes</span><b>{s.open_disputes}</b></div>
      <div className="mb-stat"><span>In escrow</span><b>{inr(s.in_escrow)}</b></div>
      <div className="mb-stat"><span>Payouts due</span><b>{s.payouts_due}</b></div>
      <div className="mb-stat"><span>Commission earned</span><b>{inr(s.commission_earned)}</b><small>on {inr(s.completed_gross)} completed</small></div>
    </div>
  );
}

function Travelers({ onAuth }) {
  const [status, setStatus] = useState("pending");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [note, setNote] = useState({});
  const list = usePaged((p) => A.travelers(p, ADMIN_CFG), { status: status || undefined, q: query || undefined }, `${status}|${query}`);
  useGate(list, onAuth);

  const decide = async (t, decision) => {
    const n = (note[t.id] || "").trim();
    if (decision !== "verify" && !n) return toast.error("Write a note for the Risk Professional first (emailed to them).");
    try {
      await A.review(t.id, decision, n, ADMIN_CFG);
      toast.success(decision === "verify" ? "Risk Professional verified." : decision === "reject" ? "Sent back to the Risk Professional." : "Risk Professional suspended.");
      list.reload();
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  return (
    <>
      <form className="mb-toolbar" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }}>
        <input type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {[["pending", "Awaiting verification"], ["verified", "Verified"], ["rejected", "Rejected"], ["suspended", "Suspended"], ["", "All"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="mb-btn">Search</button>
      </form>
      {list.error && list.errorStatus !== 401 && list.errorStatus !== 403 && <div className="mb-alert error">{list.error}</div>}
      {!list.loading && !list.rows.length && <div className="mb-empty"><i className="bi bi-inbox" /><h3>Nothing here</h3></div>}
      <div className="mb-list">
        {list.rows.map((t) => (
          <div className="mb-panel" key={t.id} style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h3>{t.full_name} <Badge s={t.status} label={t.status_label} /></h3>
                <p className="mb-muted" style={{ margin: 0 }}>{t.email} · {t.account_role} account · submitted {fmtDate(t.submitted_at)}</p>
              </div>
              {t.proof_url && <button className="mb-btn" onClick={() => travelApi.download(t.proof_url, t.proof_name).catch((e) => toast.error(apiError(e)))}><i className="bi bi-file-earmark-check" /> Proof: {t.proof_name}</button>}
            </div>
            <dl className="mb-kv" style={{ marginTop: 10 }}>
              <dt>Headline</dt><dd>{t.headline || "—"}</dd>
              <dt>Qualifications</dt><dd>{t.qualifications.join(", ") || "—"}</dd>
              <dt>Experience</dt><dd>{t.years_experience ?? "—"} years</dd>
              <dt>Expertise</dt><dd>{t.expertise.join(", ") || "—"}</dd>
              <dt>UPI ID</dt><dd className="mb-mono">{t.upi_id || "not added"}</dd>
              <dt>Trips posted</dt><dd>{t.trips}</dd>
              {t.review_note && <><dt>Last note</dt><dd>{t.review_note}</dd></>}
            </dl>
            <div className="mb-inline-form">
              <input style={{ border: "1px solid #cfe3ea", borderRadius: 9, padding: "8px 10px", font: "inherit" }} placeholder="Note to the Risk Professional (required to reject or suspend)"
                value={note[t.id] || ""} onChange={(e) => setNote({ ...note, [t.id]: e.target.value })} />
              <div className="mb-actions">
                {t.status !== "verified" && t.status !== "suspended" && <button className="mb-btn primary" onClick={() => decide(t, "verify")}><i className="bi bi-patch-check" /> Verify</button>}
                {t.status === "pending" && <button className="mb-btn" onClick={() => decide(t, "reject")}>Reject</button>}
                {t.status === "suspended" && <button className="mb-btn primary" onClick={() => decide(t, "verify")}>Reinstate</button>}
                {t.status !== "suspended" && <button className="mb-btn danger" onClick={() => decide(t, "suspend")}>Suspend</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
      <Pagination currentPage={list.page} totalPages={list.totalPages} onPageChange={list.setPage} />
    </>
  );
}

function BookingDetail({ id, onClose, onDone }) {
  const [d, setD] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { A.engagement(id, ADMIN_CFG).then(setD).catch((e) => toast.error(apiError(e))); }, [id]);

  const resolve = async (outcome) => {
    if (!note.trim()) return toast.error("Write the resolution first (shared with both sides).");
    if (!(await confirmDialog(outcome === "release"
      ? { title: "Release the payment?", message: "The Risk Professional will be paid for this booking.", confirmText: "Release payment" }
      : { title: "Refund the client?", message: "The client gets a full refund and the Risk Professional is not paid.", confirmText: "Refund in full", danger: true }))) return;
    setBusy(true);
    try {
      setD(await A.resolve(id, outcome, note.trim(), ADMIN_CFG));
      toast.success("Dispute resolved.");
      onDone();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-scope mb-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="mb-drawer" role="dialog" aria-modal="true">
        <div className="mb-drawer-head">
          <div><span className="mb-kicker">{d?.reference}</span><h2>{d?.title || "Booking"}</h2></div>
          <button className="mb-close" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg" /></button>
        </div>
        {!d ? <p className="mb-muted">Loading…</p> : (
          <>
            <Badge s={d.status} label={d.status_label} />
            <section className="mb-section">
              <dl className="mb-kv">
                <dt>City</dt><dd>{d.city}</dd>
                <dt>Client</dt><dd>{d.client.name} · {d.client.email}</dd>
                <dt>Risk Professional</dt><dd>{d.traveler.name} · {d.traveler.email}</dd>
                <dt>Amount</dt><dd>{inr(d.amount)} <span className="mb-muted">(fee {inr(d.commission)} · Risk Professional {inr(d.traveler_amount)})</span></dd>
                <dt>Payment</dt><dd>{d.payment ? <><Badge s={d.payment.status} /> <span className="mb-mono">{d.payment.razorpay_payment_id}</span></> : "—"}</dd>
                <dt>Payout</dt><dd>{d.payout ? <><Badge s={d.payout.status} /> {inr(d.payout.amount)}</> : "—"}</dd>
              </dl>
            </section>
            {d.deliverables.length > 0 && (
              <section className="mb-section"><h4>Deliverables</h4>
                {d.deliverables.map((f) => <div key={f.id}><button className="mb-link-btn" onClick={() => travelApi.download(f.download_url, f.name).catch((e) => toast.error(apiError(e)))}><i className="bi bi-download" /> {f.name}</button></div>)}
              </section>
            )}
            {d.dispute_reason && (
              <section className="mb-section"><h4>Dispute</h4>
                <p className="mb-quote">{d.dispute_reason}</p>
                {d.dispute_resolution ? <p><b>Resolution:</b> {d.dispute_resolution}</p> : d.status === "disputed" && (
                  <div className="mb-inline-form">
                    <label className="mb-field"><span>Resolution note (shared with both sides)</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></label>
                    <div className="mb-actions">
                      <button className="mb-btn primary" disabled={busy} onClick={() => resolve("release")}>Release to Risk Professional</button>
                      <button className="mb-btn danger" disabled={busy} onClick={() => resolve("refund")}>Refund client</button>
                    </div>
                  </div>
                )}
              </section>
            )}
            <section className="mb-section"><h4>Messages</h4>
              <div className="ft-thread">
                {d.messages.map((m, i) => <div key={i} className={`ft-msg${m.sender_role === "system" ? " system" : m.sender_role === "client" ? " mine" : ""}`}>{m.body}<small>{m.sender_role} · {fmtDateTime(m.created_at)}</small></div>)}
              </div>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}

function Bookings({ onAuth }) {
  const [status, setStatus] = useState("disputed");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const list = usePaged((p) => A.engagements(p, ADMIN_CFG), { status: status || undefined, q: query || undefined }, `${status}|${query}`);
  useGate(list, onAuth);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <form className="mb-toolbar" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }}>
        <input type="search" placeholder="Reference or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {[["disputed", "Disputed"], ["", "All"], ["requested", "Requested"], ["negotiating", "Negotiating"], ["agreed", "Agreed"], ["paid", "Paid (in progress)"], ["submitted", "Submitted"], ["completed", "Completed"], ["refunded", "Refunded"], ["declined", "Declined"], ["cancelled", "Cancelled"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="mb-btn">Search</button>
      </form>
      <div className="mb-table-wrap">
        <table className="mb-table">
          <thead><tr><th>Reference</th><th>Work</th><th>Client</th><th>Risk Professional</th><th>Status</th><th className="mb-num">Amount</th><th>Updated</th></tr></thead>
          <tbody>
            {list.rows.map((e) => (
              <tr key={e.id} className="clickable" onClick={() => setOpen(e.id)}>
                <td className="mb-mono">{e.reference}</td>
                <td>{e.title}<small>{e.city}</small></td>
                <td>{e.client.name}<small>{e.client.email}</small></td>
                <td>{e.traveler.name}<small>{e.traveler.email}</small></td>
                <td><Badge s={e.status} label={e.status_label} /></td>
                <td className="mb-num">{e.amount ? inr(e.amount) : "—"}</td>
                <td>{fmtDate(e.updated_at)}</td>
              </tr>
            ))}
            {!list.loading && !list.rows.length && <tr><td colSpan={7} className="mb-muted" style={{ textAlign: "center", padding: 24 }}>No bookings.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination currentPage={list.page} totalPages={list.totalPages} onPageChange={list.setPage} />
      {open && <BookingDetail id={open} onClose={close} onDone={list.reload} />}
    </>
  );
}

function Payouts({ onAuth }) {
  const [status, setStatus] = useState("eligible");
  const [utr, setUtr] = useState({});
  const list = usePaged((p) => A.payouts(p, ADMIN_CFG), { status }, status);
  useGate(list, onAuth);

  const markPaid = async (p) => {
    const v = (utr[p.id] || "").trim();
    if (!v) return toast.error("Enter the UPI / bank reference (UTR) first.");
    try {
      await A.markPaid(p.id, v, ADMIN_CFG);
      toast.success("Marked as paid. The Risk Professional has been emailed.");
      list.reload();
    } catch (e) {
      toast.error(apiError(e));
    }
  };

  return (
    <>
      <div className="mb-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {[["eligible", "Ready to pay"], ["held", "Held safely by VConnects"], ["paid", "Paid"], ["cancelled", "Cancelled"], ["all", "All"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <span className="mb-muted" style={{ alignSelf: "center" }}>Pay the Risk Professional's UPI ID from your bank, then record the UTR here.</span>
      </div>
      <div className="mb-table-wrap">
        <table className="mb-table">
          <thead><tr><th>Booking</th><th>Risk Professional</th><th>UPI ID</th><th className="mb-num">Amount</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {list.rows.map((p) => (
              <tr key={p.id}>
                <td className="mb-mono">{p.engagement.reference}<small>{p.engagement.city}</small></td>
                <td>{p.traveler.name}<small>{p.traveler.email}</small></td>
                <td className="mb-mono">{p.traveler.upi_id || <span style={{ color: "#b03a3a" }}>missing</span>}</td>
                <td className="mb-num"><b>{inr(p.amount)}</b></td>
                <td><Badge s={p.status} />{p.utr && <small>UTR {p.utr}</small>}</td>
                <td>
                  {p.status === "eligible" ? (
                    <div style={{ display: "flex", gap: 6 }}>
                      <input style={{ border: "1px solid #cfe3ea", borderRadius: 8, padding: "6px 8px", width: 140 }} placeholder="UTR" value={utr[p.id] || ""} onChange={(e) => setUtr({ ...utr, [p.id]: e.target.value })} />
                      <button className="mb-btn primary" onClick={() => markPaid(p)}>Mark paid</button>
                    </div>
                  ) : p.paid_at ? fmtDate(p.paid_at) : "—"}
                </td>
              </tr>
            ))}
            {!list.loading && !list.rows.length && <tr><td colSpan={6} className="mb-muted" style={{ textAlign: "center", padding: 24 }}>Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination currentPage={list.page} totalPages={list.totalPages} onPageChange={list.setPage} />
    </>
  );
}

export default function TravelAdmin() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? params.get("tab") : "travelers";
  const [gate, setGate] = useState(null);
  const onAuth = useCallback((status) => (status === 401 || status === 403) && setGate(status), []);

  return (
    <main className="mb-admin-page">
      <div className="mb-page">
        <AdminNav />
        {gate ? <AdminGate status={gate} /> : (
          <>
            <div className="mb-page-head">
              <div>
                <span className="mb-kicker">VConnects admin</span>
                <h1>Freelance Travel (FT)</h1>
                <p>Verify Risk Professionals, resolve disputes and pay out Risk Professionals.</p>
              </div>
            </div>
            <Summary onAuth={onAuth} />
            <div className="mb-tabs" role="tablist">
              {TABS.map((t) => (
                <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? "active" : ""} onClick={() => setParams({ tab: t.key })}>
                  <i className={`bi ${t.icon}`} /> {t.label}
                </button>
              ))}
            </div>
            {tab === "travelers" && <Travelers onAuth={onAuth} />}
            {tab === "bookings" && <Bookings onAuth={onAuth} />}
            {tab === "payouts" && <Payouts onAuth={onAuth} />}
          </>
        )}
      </div>
    </main>
  );
}
