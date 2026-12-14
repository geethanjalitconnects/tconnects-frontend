// Bookings list: "My bookings" (as client) or "Work requests" (as traveler).
import { useState } from "react";
import Pagination from "../../../components/Pagination";
import usePaged from "../../mentorship/booking/usePaged";
import { travelApi } from "../../../services/travelApi";
import { fmtDate, inr, shortRange, toneOf } from "../ftUtils";
import EngagementDrawer from "./EngagementDrawer";

export default function EngagementList({ role, openId, onOpenChange }) {
  const [status, setStatus] = useState("open");
  const list = usePaged((p) => travelApi.listEngagements(p), { role, status }, `${role}-${status}`);
  const isClient = role === "client";

  return (
    <div>
      <div className="mb-tabs" role="tablist">
        {[["open", "Active"], ["closed", "Closed"]].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={status === k} className={status === k ? "active" : ""} onClick={() => setStatus(k)}>{l}</button>
        ))}
      </div>

      {list.error && <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {list.error}</div>}
      {!list.loading && !list.rows.length && !list.error && (
        <div className="mb-empty">
          <i className={`bi bi-${isClient ? "briefcase" : "inbox"}`} />
          <h3>{status === "open" ? (isClient ? "No active bookings" : "No work requests yet") : "Nothing closed yet"}</h3>
          <p>{isClient ? "Find a Risk Professional going to your city and send a request." : "Requests from clients for your posted trips will appear here."}</p>
        </div>
      )}

      <div className="mb-list">
        {list.rows.map((e) => (
          <button type="button" className="mb-card" key={e.id} onClick={() => onOpenChange(e.id)} style={{ textAlign: "left", font: "inherit", cursor: "pointer", width: "100%" }}>
            <div className="mb-avatar"><i className="bi bi-geo-alt" /></div>
            <div className="mb-card-main">
              <h3>{e.title}</h3>
              <p>{e.city} · {shortRange(e.trip_dates[0], e.trip_dates[1])} · {isClient ? "Risk Professional" : "Client"}: {e.counterpart}</p>
              <div className="mb-card-meta">
                <span className={`mb-badge tone-${toneOf(e.status)}`}>{e.status_label}</span>
                <span className="mb-muted mb-mono">{e.reference}</span>
                <span className="mb-muted">Due {fmtDate(e.deadline)}</span>
                {e.needs_you && <span className="ft-card-needs"><i className="bi bi-exclamation-circle-fill" /> {e.needs_you}</span>}
              </div>
            </div>
            <div className="mb-card-side">
              {e.amount != null && <b>{inr(e.amount)}</b>}
              <span className="mb-link-btn">Open <i className="bi bi-chevron-right" /></span>
            </div>
          </button>
        ))}
      </div>
      <Pagination currentPage={list.page} totalPages={list.totalPages} onPageChange={list.setPage} />

      {openId && <EngagementDrawer id={openId} onClose={() => onOpenChange(null)} onChanged={list.reload} />}
    </div>
  );
}
