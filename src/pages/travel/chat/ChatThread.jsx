// One FT conversation (client <-> traveler). Used in the Messages tab and inside the booking panel.
// Loads the latest messages, then checks for new ones every few seconds while the page is visible.
// Render it with key={engagementId} so switching conversations starts fresh.
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { travelApi } from "../../../services/travelApi";
import { apiError } from "../../../services/mentorshipApi";

const POLL_MS = 5000;

const dayLabel = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};
const timeLabel = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** Only what people wrote (booking updates stay out of the chat), split into day sections. */
function buildRows(msgs) {
  const rows = [];
  let lastDay = "";
  for (const m of msgs) {
    if (m.role === "system") continue;
    const day = dayLabel(m.created_at);
    if (day !== lastDay) {
      rows.push({ type: "day", key: `day-${m.id}`, day });
      lastDay = day;
    }
    rows.push({ type: "msg", key: m.id, m });
  }
  return rows;
}

/** Tell the sidebar badge (useFtUnread) to refresh now instead of waiting for its next check. */
const pingUnread = () => window.dispatchEvent(new Event("ft:chat-read"));

export default function ChatThread({ engagementId, height = 420, onMessage }) {
  const [msgs, setMsgs] = useState(null);
  const [meta, setMeta] = useState(null); // { role, can_message, contacts_visible, status_label }
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const lastIdRef = useRef(0);
  const stickRef = useRef(true); // keep scrolled to the bottom unless the user scrolled up
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const merge = useCallback((incoming) => {
    if (!incoming.length) return;
    lastIdRef.current = Math.max(lastIdRef.current, ...incoming.map((m) => m.id));
    setMsgs((prev) => {
      const seen = new Set((prev || []).map((m) => m.id));
      return [...(prev || []), ...incoming.filter((m) => !seen.has(m.id))];
    });
  }, []);

  // First load + polling.
  useEffect(() => {
    let alive = true;
    lastIdRef.current = 0;
    stickRef.current = true;

    const fetchNew = async (first) => {
      if (!first && document.visibilityState !== "visible") return;
      try {
        const r = await travelApi.chatMessages(engagementId, first ? undefined : lastIdRef.current);
        if (!alive) return;
        setMeta({ role: r.role, can_message: r.can_message, contacts_visible: r.contacts_visible, status_label: r.status_label });
        if (first) {
          lastIdRef.current = r.messages.length ? r.messages[r.messages.length - 1].id : 0;
          setMsgs(r.messages);
        } else if (r.messages.length) {
          merge(r.messages);
          onMessageRef.current?.();
        }
        if (first || r.messages.length) pingUnread();
      } catch (e) {
        if (alive && first) setError(apiError(e, "Could not load messages."));
      }
    };

    fetchNew(true);
    const timer = setInterval(() => fetchNew(false), POLL_MS);
    const onVis = () => document.visibilityState === "visible" && fetchNew(false);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [engagementId, merge]);

  // Scroll to the newest message when it arrives (if the user is at the bottom).
  useEffect(() => {
    const el = listRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const onScroll = () => {
    const el = listRef.current;
    if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  };

  const send = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const r = await travelApi.chatSend(engagementId, body);
      stickRef.current = true;
      merge([r.message]);
      setText("");
      if (r.message.redacted) toast("Contact details were hidden. They're shared automatically once the booking is paid.", { icon: "🔒" });
      onMessageRef.current?.();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSending(false);
    }
  };

  if (error) return <div className="mb-alert error"><i className="bi bi-exclamation-circle" /> {error}</div>;
  if (!msgs) return <p className="mb-muted">Loading messages…</p>;

  const otherLabel = meta?.role === "client" ? "Risk Professional" : "Client";

  return (
    <div className="ft-chat">
      {meta && !meta.contacts_visible && (
        <div className="ft-chat-note"><i className="bi bi-shield-lock" /> Phone numbers, emails and links are hidden until the booking is paid.</div>
      )}
      <div className="ft-chat-list" ref={listRef} onScroll={onScroll} style={{ height }} aria-live="polite">
        {!msgs.some((m) => m.role !== "system") && <div className="ft-chat-empty"><i className="bi bi-chat-dots" /><span>No messages yet. Say hello and ask anything about the work.</span></div>}
        {buildRows(msgs).map((row) => {
          if (row.type === "day") return <div key={row.key} className="ft-chat-day"><span>{row.day}</span></div>;
          const { m } = row;
          return (
            <div key={row.key} className={`ft-bubble${m.mine ? " mine" : ""}`}>
              {!m.mine && <b className="ft-bubble-who">{otherLabel}</b>}
              <span className="ft-bubble-body">{m.body}</span>
              <small>{timeLabel(m.created_at)}{m.redacted ? " · contact hidden" : ""}</small>
            </div>
          );
        })}
      </div>
      {meta?.can_message ? (
        <form className="ft-chat-compose" onSubmit={send}>
          <textarea
            rows={1}
            maxLength={2000}
            value={text}
            placeholder={`Message the ${otherLabel.toLowerCase()}…  (Enter to send, Shift+Enter for a new line)`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
            }}
          />
          <button className="mb-btn primary" disabled={sending || !text.trim()} aria-label="Send message">
            <i className="bi bi-send-fill" />
          </button>
        </form>
      ) : (
        <div className="ft-chat-closed"><i className="bi bi-lock" /> This conversation is closed ({meta?.status_label}).</div>
      )}
    </div>
  );
}
