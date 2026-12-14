// One FT booking from start to finish: terms → NDA → payment → delivery → approval → rating, with messaging.
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { AuthContext } from "../../../context/AuthContext";
import { payEscrow, travelApi } from "../../../services/travelApi";
import { apiError } from "../../../services/mentorshipApi";
import ChatThread from "../chat/ChatThread";
import BookingProgress from "../chat/BookingProgress";
import { STATUS_HELP, fmtDate, fmtDateTime, inr, loadRazorpay, shortRange, toneOf } from "../ftUtils";
import { confirmDialog } from "../../../components/ConfirmDialog";

const DELIVERABLE_EXT = /\.(pdf|docx?|xlsx?|pptx?|zip|jpe?g|png)$/i;

function Section({ title, children, right }) {
  return (
    <section className="mb-section">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <h4>{title}</h4>{right}
      </div>
      {children}
    </section>
  );
}

function OfferBox({ offer, label }) {
  return (
    <div className="ft-offer">
      <div className="ft-offer-head"><span>{label}</span><span>{fmtDateTime(offer.created_at)}</span></div>
      <div className="ft-offer-amount">{offer.hours} h × {inr(offer.rate)} = {inr(offer.amount)}</div>
      <p className="mb-muted" style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{offer.scope}</p>
      {offer.note && <p style={{ margin: "6px 0 0", fontSize: ".84rem" }}><b>Note:</b> {offer.note}</p>}
    </div>
  );
}

export default function EngagementDrawer({ id, onClose, onChanged }) {
  const { user } = useContext(AuthContext) || {};
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState(""); // counter | decline | changes | dispute
  const [form, setForm] = useState({});
  const [ndaName, setNdaName] = useState(user?.full_name || "");
  const [ndaAgree, setNdaAgree] = useState(false);
  const [file, setFile] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const load = useCallback(() => {
    travelApi.getEngagement(id).then(setD).catch((e) => setError(apiError(e, "Could not open this booking.")));
  }, [id]);

  useEffect(() => {
    load();
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [load]);


  const act = async (fn, ok) => {
    setBusy(true);
    try {
      const next = await fn();
      if (next && next.id) setD(next);
      else load();
      setPanel("");
      onChanged?.();
      if (ok) toast.success(ok);
      return true;
    } catch (e) {
      toast.error(e instanceof Error && !e.response ? e.message : apiError(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openPanel = (name) => {
    setPanel(panel === name ? "" : name);
    if (name === "counter" && d) {
      const base = d.pending_offer || d.offers[d.offers.length - 1];
      setForm({ scope: base?.scope || d.description, hours: base?.hours || "", rate: base?.rate || d.trip.hourly_rate, note: "" });
    } else setForm({ text: "" });
  };

  const pay = async () => {
    setBusy(true);
    try {
      const res = await payEscrow(d.id, loadRazorpay);
      if (res.status === "paid") {
        setD(res.engagement);
        onChanged?.();
        toast.success("Payment received and held safely by VConnects. Booking confirmed.");
      }
    } catch (e) {
      toast.error(e?.response ? apiError(e) : e.message);
    } finally {
      setBusy(false);
    }
  };

  const pickFile = (f) => {
    if (!f) return;
    if (!DELIVERABLE_EXT.test(f.name)) return toast.error("Upload a PDF, Word, Excel, PowerPoint, ZIP, JPG or PNG file.");
    if (f.size > 15 * 1024 * 1024) return toast.error("Keep each file under 15 MB.");
    setFile(f);
  };

  const body = (() => {
    if (error) return <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {error}</div>;
    if (!d) return <p className="mb-muted">Loading…</p>;
    const isClient = d.role === "client";
    const can = d.can;
    const theirLabel = isClient ? "the Risk Professional" : "the client";
    const pending = d.pending_offer;

    return (
      <>
        <div className="mb-card-meta" style={{ marginBottom: 12 }}>
          <span className={`mb-badge tone-${toneOf(d.status)}`}>{d.status_label}</span>
          <span className="mb-muted mb-mono">{d.reference}</span>
        </div>
        {d.progress ? <BookingProgress progress={d.progress} />
          : d.needs_you ? <div className="ft-needs"><i className="bi bi-exclamation-circle-fill" /> Your turn: {d.needs_you}</div>
            : STATUS_HELP[d.status] && <p className="mb-muted" style={{ marginTop: 0 }}>{STATUS_HELP[d.status]}</p>}

        <Section title="Request">
          <dl className="mb-kv">
            <dt>City & dates</dt><dd>{d.trip.city} · {shortRange(d.trip.start_date, d.trip.end_date)}</dd>
            <dt>Deadline</dt><dd>{fmtDate(d.deadline)}</dd>
            <dt>{isClient ? "Risk Professional" : "Client"}</dt>
            <dd>
              {isClient ? <>{d.traveler.name} {d.traveler.verified && <span className="ft-verified"><i className="bi bi-patch-check-fill" /> Verified</span>}</>
                : <>{d.client.name}{d.client.company_name ? ` · ${d.client.company_name}` : ""}</>}
            </dd>
            {d.counterpart_contact && <><dt>Contact</dt><dd><b>{d.counterpart_contact.name}</b> · <a href={`mailto:${d.counterpart_contact.email}`}>{d.counterpart_contact.email}</a></dd></>}
          </dl>
          <p className="mb-quote" style={{ marginTop: 10 }}>{d.description}</p>
        </Section>

        {/* ---------------- Terms ---------------- */}
        <Section title="Terms">
          {d.terms ? (
            <div className="ft-money">
              <span>{d.terms.hours} h × {inr(d.terms.rate)}</span><b>{inr(d.terms.amount)}</b>
              {!isClient && <><span>Platform fee ({d.terms.commission_pct}%)</span><span>− {inr(d.terms.commission)}</span>
                <span className="total">You receive</span><span className="total">{inr(d.terms.traveler_amount)}</span></>}
              {isClient && <><span className="total">Total (held safely by VConnects)</span><span className="total">{inr(d.terms.amount)}</span></>}
            </div>
          ) : pending ? (
            <OfferBox offer={pending} label={pending.by_role === d.role ? `Your proposal · waiting for ${theirLabel}` : `Proposed by ${theirLabel}`} />
          ) : <p className="mb-muted">No open terms.</p>}

          {(can.accept || can.counter || can.decline) && (
            <div className="mb-actions" style={{ marginTop: 10 }}>
              {can.accept && <button className="mb-btn primary" disabled={busy} onClick={() => act(() => travelApi.accept(d.id), "Terms agreed.")}><i className="bi bi-check2-circle" /> Accept terms</button>}
              {can.counter && <button className="mb-btn" disabled={busy} onClick={() => openPanel("counter")}><i className="bi bi-arrow-left-right" /> Propose changes</button>}
              {can.decline && <button className="mb-btn danger" disabled={busy} onClick={() => openPanel("decline")}>{isClient ? "Cancel request" : "Decline"}</button>}
            </div>
          )}
          {panel === "counter" && (
            <form className="mb-inline-form" onSubmit={(e) => {
              e.preventDefault();
              const hours = Number(form.hours), rate = Number(form.rate);
              if (String(form.scope).trim().length < 10) return toast.error("Describe the scope (10+ characters).");
              if (!Number.isInteger(hours) || hours < 1 || hours > d.trip.hours_available) return toast.error(`Hours between 1 and ${d.trip.hours_available}.`);
              if (!Number.isInteger(rate) || rate < 200) return toast.error("Enter a valid hourly rate.");
              act(() => travelApi.counter(d.id, { scope: form.scope.trim(), hours, rate, note: form.note.trim() }), "New terms sent.");
            }}>
              <label className="mb-field"><span>Scope</span><textarea rows={3} maxLength={3000} value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} /></label>
              <div className="ft-row">
                <label className="mb-field"><span>Hours</span><input type="number" min={1} max={d.trip.hours_available} value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></label>
                <label className="mb-field"><span>Rate ₹/h</span><input type="number" min={200} value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></label>
              </div>
              <label className="mb-field"><span>Note (optional)</span><input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
              <p className="mb-muted" style={{ margin: 0 }}>Total: <b>{inr((Number(form.hours) || 0) * (Number(form.rate) || 0))}</b></p>
              <div className="mb-actions"><button type="button" className="mb-btn" onClick={() => setPanel("")}>Cancel</button><button className="mb-btn primary" disabled={busy}>Send terms</button></div>
            </form>
          )}
          {panel === "decline" && (
            <form className="mb-inline-form" onSubmit={(e) => { e.preventDefault(); act(() => travelApi.decline(d.id, form.text.trim()), isClient ? "Request cancelled." : "Request declined."); }}>
              <label className="mb-field"><span>Reason (optional, shared with {theirLabel})</span><input maxLength={300} value={form.text} onChange={(e) => setForm({ text: e.target.value })} /></label>
              <div className="mb-actions"><button type="button" className="mb-btn" onClick={() => setPanel("")}>Back</button><button className="mb-btn danger" disabled={busy}>{isClient ? "Cancel request" : "Decline"}</button></div>
            </form>
          )}
          {d.offers.length > 1 && (
            <details style={{ marginTop: 10 }}>
              <summary className="mb-link-btn" style={{ cursor: "pointer" }}>Negotiation history ({d.offers.length})</summary>
              <div className="mb-list" style={{ marginTop: 8, gap: 8 }}>
                {d.offers.map((o) => <OfferBox key={o.id} offer={o} label={`${o.by_role === d.role ? "You" : o.by_role === "client" ? "Client" : "Risk Professional"} · ${o.status}`} />)}
              </div>
            </details>
          )}
        </Section>

        {/* ---------------- NDA + payment ---------------- */}
        {d.terms && (
          <Section title="NDA & payment">
            <div className="ft-sig">
              <span className={d.nda.client_signed_at ? "ok" : "wait"}><i className={`bi bi-${d.nda.client_signed_at ? "check-circle-fill" : "circle"}`} /> Client {d.nda.client_signed_at ? `signed ${fmtDate(d.nda.client_signed_at)}` : "not signed"}</span>
              <span className={d.nda.traveler_signed_at ? "ok" : "wait"}><i className={`bi bi-${d.nda.traveler_signed_at ? "check-circle-fill" : "circle"}`} /> Risk Professional {d.nda.traveler_signed_at ? `signed ${fmtDate(d.nda.traveler_signed_at)}` : "not signed"}</span>
            </div>
            {can.sign_nda && (
              <form className="mb-inline-form" onSubmit={(e) => {
                e.preventDefault();
                if (!ndaAgree) return toast.error("Tick the box to agree.");
                if (ndaName.trim().length < 3) return toast.error("Type your full name to sign.");
                act(() => travelApi.signNda(d.id, ndaName.trim()), "NDA signed.");
              }}>
                <div className="ft-nda">{d.nda.text}</div>
                <label className="ft-check" style={{ background: "#fff" }}>
                  <input type="checkbox" checked={ndaAgree} onChange={(e) => setNdaAgree(e.target.checked)} />
                  <span>I have read and agree to this NDA (version {d.nda.version}).</span>
                </label>
                <label className="mb-field"><span>Type your full name to sign</span><input value={ndaName} maxLength={200} onChange={(e) => setNdaName(e.target.value)} /></label>
                <div className="mb-actions"><button className="mb-btn primary" disabled={busy}><i className="bi bi-pen" /> Sign NDA</button></div>
              </form>
            )}
            {!can.sign_nda && d.nda.you_signed && (
              <details><summary className="mb-link-btn" style={{ cursor: "pointer" }}>View NDA</summary><div className="ft-nda" style={{ marginTop: 6 }}>{d.nda.text}</div></details>
            )}
            {can.pay && (
              <div className="mb-alert info" style={{ marginTop: 10, alignItems: "center" }}>
                <i className="bi bi-safe" />
                <span style={{ flex: 1 }}>Pay {inr(d.terms.amount)}. VConnects holds it safely and releases it to the Risk Professional only after you approve the work.</span>
                <button className="mb-btn primary" disabled={busy} onClick={pay}>{busy ? "Opening…" : `Pay ${inr(d.terms.amount)}`}</button>
              </div>
            )}
            {d.payment && (
              <dl className="mb-kv" style={{ marginTop: 8 }}>
                <dt>Payment</dt><dd><span className={`mb-badge tone-${toneOf(d.payment.status)}`}>{d.payment.status_label}</span> {d.payment.paid_at && <span className="mb-muted">{fmtDateTime(d.payment.paid_at)}</span>}</dd>
                {d.payment.refunded > 0 && <><dt>Refunded</dt><dd>{inr(d.payment.refunded)}</dd></>}
                {d.payout && <><dt>Your payout</dt><dd><span className={`mb-badge tone-${toneOf(d.payout.status)}`}>{d.payout.status_label}</span> {inr(d.payout.amount)}{d.payout.utr && <span className="mb-muted mb-mono"> · UTR {d.payout.utr}</span>}</dd></>}
              </dl>
            )}
          </Section>
        )}

        {/* ---------------- Work ---------------- */}
        {["paid", "submitted", "completed", "disputed", "refunded"].includes(d.status) && (
          <Section title="Report & evidence">
            {!d.deliverables.length && <p className="mb-muted">{isClient ? "The Risk Professional hasn't uploaded files yet." : "Upload your report and any evidence, then submit."}</p>}
            <div className="mb-list" style={{ gap: 6 }}>
              {d.deliverables.map((f) => (
                <div key={f.id} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: ".86rem" }}>
                  <i className="bi bi-file-earmark-text" />
                  <span style={{ flex: 1, overflowWrap: "anywhere" }}>{f.name}{f.note && <span className="mb-muted"> · {f.note}</span>}</span>
                  <button className="mb-link-btn" onClick={() => travelApi.download(f.download_url, f.name).catch((e) => toast.error(apiError(e)))}><i className="bi bi-download" /> Download</button>
                </div>
              ))}
            </div>
            {can.upload && (
              <form className="mb-inline-form" onSubmit={(e) => {
                e.preventDefault();
                if (!file) return toast.error("Choose a file first.");
                act(() => travelApi.uploadDeliverable(d.id, file, form.fileNote || ""), "File uploaded.").then((ok) => ok && setFile(null));
              }}>
                <label className="ft-file">
                  <i className="bi bi-cloud-arrow-up" /><span style={{ flex: 1 }}>{file ? file.name : "PDF, Word, Excel, PowerPoint, ZIP or images · up to 15 MB"}</span>
                  <span className="mb-btn">Choose file</span>
                  <input type="file" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <label className="mb-field"><span>Note (optional)</span><input maxLength={500} value={form.fileNote || ""} onChange={(e) => setForm({ ...form, fileNote: e.target.value })} /></label>
                <div className="mb-actions">
                  <button className="mb-btn" disabled={busy || !file}>Upload</button>
                  {can.submit && <button type="button" className="mb-btn primary" disabled={busy} onClick={() => act(() => travelApi.submitWork(d.id, ""), "Submitted for the client's review.")}><i className="bi bi-send" /> Submit work</button>}
                </div>
              </form>
            )}
            {(can.approve || can.request_changes) && (
              <div className="mb-actions" style={{ marginTop: 10 }}>
                <button className="mb-btn primary" disabled={busy} onClick={async () => (await confirmDialog({ title: "Approve the work?", message: "VConnects will release the payment to the Risk Professional. Do this only if you're happy with the work.", confirmText: "Approve & release" })) && act(() => travelApi.approve(d.id), "Approved. Payment released.")}><i className="bi bi-check2-all" /> Approve & release payment</button>
                <button className="mb-btn" disabled={busy} onClick={() => openPanel("changes")}>Request changes</button>
              </div>
            )}
            {panel === "changes" && (
              <form className="mb-inline-form" onSubmit={(e) => { e.preventDefault(); if (!form.text.trim()) return toast.error("Say what needs to change."); act(() => travelApi.requestChanges(d.id, form.text.trim()), "Sent to the Risk Professional."); }}>
                <label className="mb-field"><span>What needs to change?</span><textarea rows={3} maxLength={1000} value={form.text} onChange={(e) => setForm({ text: e.target.value })} /></label>
                <div className="mb-actions"><button type="button" className="mb-btn" onClick={() => setPanel("")}>Back</button><button className="mb-btn primary" disabled={busy}>Send</button></div>
              </form>
            )}
            {can.dispute && panel !== "dispute" && (
              <button className="mb-link-btn" style={{ marginTop: 10, color: "#b03a3a" }} onClick={() => openPanel("dispute")}><i className="bi bi-flag" /> Report a problem</button>
            )}
            {panel === "dispute" && (
              <form className="mb-inline-form" onSubmit={(e) => { e.preventDefault(); if (form.text.trim().length < 10) return toast.error("Describe the problem (10+ characters)."); act(() => travelApi.dispute(d.id, form.text.trim()), "Dispute raised. VConnects will review it."); }}>
                <label className="mb-field"><span>What went wrong?</span><textarea rows={3} maxLength={2000} value={form.text} onChange={(e) => setForm({ text: e.target.value })} />
                  <small>The money stays held safely by VConnects while we review. We'll contact both sides.</small></label>
                <div className="mb-actions"><button type="button" className="mb-btn" onClick={() => setPanel("")}>Back</button><button className="mb-btn danger" disabled={busy}>Raise dispute</button></div>
              </form>
            )}
            {d.dispute && (
              <div className={`mb-alert ${d.dispute.resolution ? "info" : "warn"}`} style={{ marginTop: 10 }}>
                <i className="bi bi-flag" />
                <span><b>Dispute:</b> {d.dispute.reason}{d.dispute.resolution && <><br /><b>Resolution:</b> {d.dispute.resolution}</>}</span>
              </div>
            )}
          </Section>
        )}

        {/* ---------------- Ratings ---------------- */}
        {d.status === "completed" && (
          <Section title="Ratings">
            {d.reviews.mine ? <p style={{ margin: 0, fontSize: ".86rem" }}>You rated {theirLabel}: <span className="ft-stars">{"★".repeat(d.reviews.mine.rating)}</span> {d.reviews.mine.comment}</p> : can.review && (
              <form className="mb-inline-form" onSubmit={(e) => { e.preventDefault(); if (!rating) return toast.error("Choose a rating."); act(() => travelApi.review(d.id, rating, comment.trim()), "Thanks for rating."); }}>
                <span style={{ fontWeight: 700, fontSize: ".86rem" }}>Rate {theirLabel}</span>
                <div className="ft-rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-label={`${n} star`} className={n <= rating ? "on" : ""} onClick={() => setRating(n)}>★</button>)}</div>
                <input className="mb-field" style={{ border: "1px solid #cfe3ea", borderRadius: 10, padding: "8px 10px" }} maxLength={500} placeholder="Optional comment" value={comment} onChange={(e) => setComment(e.target.value)} />
                <div className="mb-actions"><button className="mb-btn primary" disabled={busy}>Submit rating</button></div>
              </form>
            )}
            {d.reviews.theirs && <p style={{ margin: "8px 0 0", fontSize: ".86rem" }}>{isClient ? "Risk Professional" : "Client"} rated you: <span className="ft-stars">{"★".repeat(d.reviews.theirs.rating)}</span> {d.reviews.theirs.comment}</p>}
          </Section>
        )}

        {/* ---------------- Messages (live chat with the other side) ---------------- */}
        <Section title={`Chat with ${theirLabel}`}>
          {/* New messages from the other side also refresh the booking: they often follow a status change. */}
          <ChatThread key={d.id} engagementId={d.id} height={300} onMessage={load} />
        </Section>
      </>
    );
  })();

  return createPortal(
    <div className="mb-scope mb-overlay" onMouseDown={(e) => e.target === e.currentTarget && closeRef.current()}>
      <aside className="mb-drawer" role="dialog" aria-modal="true" aria-label="Booking details">
        <div className="mb-drawer-head">
          <div><span className="mb-kicker">RFT booking</span><h2>{d?.title || "Booking"}</h2></div>
          <button className="mb-close" onClick={() => closeRef.current()} aria-label="Close"><i className="bi bi-x-lg" /></button>
        </div>
        {body}
      </aside>
    </div>,
    document.body,
  );
}
