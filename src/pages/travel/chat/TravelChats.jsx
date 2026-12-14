// Messages tab: every FT conversation of the signed-in user, as client and as traveler.
// Left: conversation list (search, filter, unread). Right: the selected conversation.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { travelApi } from "../../../services/travelApi";
import { apiError } from "../../../services/mentorshipApi";
import { toneOf } from "../ftUtils";
import ChatThread from "./ChatThread";
import BookingProgress from "./BookingProgress";

const LIST_POLL_MS = 15000;
const FILTERS = [["", "All"], ["client", "As client"], ["traveler", "As Risk Professional"]];

const when = (iso) => {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function TravelChats({ onOpenBooking }) {
  const [params, setParams] = useSearchParams();
  const selected = Number(params.get("chat")) || null;
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [chats, setChats] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const p = { page_size: 50 };
    if (role) p.role = role;
    if (query) p.q = query;
    return travelApi.chats(p).then((r) => { setChats(r.results || []); setError(""); }).catch((e) => setError(apiError(e)));
  }, [role, query]);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), LIST_POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const open = (id) => setParams({ tab: "messages", chat: String(id) });
  const back = () => setParams({ tab: "messages" });
  const current = chats?.find((c) => c.id === selected);
  // Opening a conversation clears its unread count straight away in the list.
  const shown = (chats || []).map((c) => (c.id === selected ? { ...c, unread: 0 } : c));

  return (
    <div className={`ft-inbox${selected ? " has-chat" : ""}`}>
      <aside className="ft-inbox-list">
        <form className="ft-inbox-search" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }}>
          <i className="bi bi-search" />
          <input type="search" placeholder="Search by work, city or reference" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setQuery(""); }} />
        </form>
        <div className="ft-inbox-filters" role="tablist">
          {FILTERS.map(([v, l]) => (
            <button key={v || "all"} type="button" role="tab" aria-selected={role === v} className={role === v ? "active" : ""} onClick={() => setRole(v)}>{l}</button>
          ))}
        </div>
        {error && <div className="mb-alert error" style={{ margin: 8 }}>{error}</div>}
        {chats && !chats.length && (
          <div className="ft-inbox-empty">
            <i className="bi bi-chat-square-text" />
            <b>No conversations yet</b>
            <span>A conversation starts when a client sends a request for a trip. Both sides can then message here.</span>
          </div>
        )}
        {!chats && !error && <p className="mb-muted" style={{ padding: 12 }}>Loading…</p>}
        <ul>
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" className={`ft-inbox-item${c.id === selected ? " active" : ""}${c.unread ? " unread" : ""}`} onClick={() => open(c.id)}>
                <span className="ft-inbox-avatar" aria-hidden="true">{(c.counterpart || "?").charAt(0)}</span>
                <span className="ft-inbox-main">
                  <span className="ft-inbox-top">
                    <b>{c.counterpart}</b>
                    <small>{when(c.last_message_at)}</small>
                  </span>
                  <span className="ft-inbox-title">{c.title} · {c.city}</span>
                  <span className="ft-inbox-preview">
                    {c.last_message ? `${c.last_message.mine ? "You: " : ""}${c.last_message.body}` : "No messages yet"}
                  </span>
                </span>
                <span className="ft-inbox-side">
                  <span className={`ft-role ${c.role}`} title="Your role in this booking">{c.role === "client" ? "As client" : "As Risk Professional"}</span>
                  {c.unread > 0 && <span className="ft-unread" aria-label={`${c.unread} unread`}>{c.unread > 99 ? "99+" : c.unread}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="ft-inbox-thread">
        {!selected ? (
          <div className="ft-inbox-empty big">
            <i className="bi bi-chat-dots" />
            <b>Select a conversation</b>
            <span>Clients and Risk Professionals chat here about the work, dates and terms.</span>
          </div>
        ) : (
          <>
            <header className="ft-thread-head">
              <button type="button" className="ft-thread-back" onClick={back} aria-label="Back to conversations"><i className="bi bi-arrow-left" /></button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{current?.counterpart || "Conversation"}</b>
                <span>
                  {current ? <>{current.title} · {current.city} · <span className="mb-mono">{current.reference}</span></> : "Loading…"}
                </span>
              </div>
              {current && <span className={`mb-badge tone-${toneOf(current.status)}`}>{current.status_label}</span>}
              {current && (
                <button type="button" className="mb-btn" onClick={() => onOpenBooking(current.role, current.id)}>
                  <i className="bi bi-box-arrow-up-right" /> Open booking
                </button>
              )}
            </header>
            {current?.progress && <BookingProgress progress={current.progress} compact />}
            <ChatThread key={selected} engagementId={selected} height="min(56vh, 520px)" onMessage={load} />
          </>
        )}
      </section>
    </div>
  );
}