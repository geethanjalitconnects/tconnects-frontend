// Step tracker for an FT booking: Requested -> Terms agreed -> NDA signed -> Paid -> Work submitted -> Approved,
// plus one line saying what happens next and who has to act. Data comes from the API ("progress").
const fmt = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

const fmtShort = (iso) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");

const STATE_ICON = {
  turn: "bi-hand-index-thumb",
  waiting: "bi-hourglass-split",
  done: "bi-check-circle-fill",
  stopped: "bi-x-circle",
  dispute: "bi-flag-fill",
};

export default function BookingProgress({ progress, compact = false }) {
  if (!progress) return null;
  const { steps, state, next, your_turn: yourTurn } = progress;
  const tone = yourTurn ? "turn" : state === "active" ? "waiting" : state;
  const stopped = state === "stopped" || state === "dispute";

  return (
    <div className={`ft-progress${compact ? " compact" : ""}`}>
      <ol className={`ft-steps-track${stopped ? " stopped" : ""}`} aria-label="Booking progress">
        {steps.map((s, i) => (
          <li
            key={s.key}
            className={`ft-step${s.done ? " done" : ""}${s.current ? " current" : ""}`}
            title={s.done && s.at ? `${s.label} · ${fmt(s.at)}` : s.label}
            aria-current={s.current ? "step" : undefined}
          >
            <span className="ft-step-dot">{s.done ? <i className="bi bi-check-lg" /> : i + 1}</span>
            <span className="ft-step-label">{s.label}</span>
            {!compact && s.done && s.at && <span className="ft-step-at">{fmtShort(s.at)}</span>}
          </li>
        ))}
      </ol>
      <div className={`ft-next ${tone}`} role="status">
        <i className={`bi ${STATE_ICON[tone] || "bi-info-circle"}`} />
        <span>
          {yourTurn && <b>Your turn: </b>}
          {next}
        </span>
      </div>
    </div>
  );
}
