// In-page confirm / notice dialogs that replace the browser's "localhost says…" / "v-connects.com says…" pop-ups.
//
//   import { confirmDialog, noticeDialog } from "../../components/ConfirmDialog";
//   if (!(await confirmDialog({ title: "Close this trip?", message: "…", confirmText: "Close trip", danger: true }))) return;
//   await noticeDialog({ title: "Coming soon", message: "…" });
//
// No provider needed: each call mounts a small React root on <body> and removes it when answered.
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./ConfirmDialog.css";

function Dialog({ title, message, confirmText, cancelText, danger, icon, onAnswer }) {
  const okRef = useRef(null);
  useEffect(() => {
    okRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onAnswer(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onAnswer]);

  return (
    <div className="vc-dlg-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onAnswer(false)}>
      <div className="vc-dlg" role="alertdialog" aria-modal="true" aria-labelledby="vc-dlg-title" aria-describedby="vc-dlg-msg">
        <div className={`vc-dlg-icon${danger ? " danger" : ""}`}>
          <i className={`bi ${icon || (danger ? "bi-exclamation-triangle" : cancelText === null ? "bi-info-circle" : "bi-question-circle")}`} />
        </div>
        {title && <h3 id="vc-dlg-title">{title}</h3>}
        {message && <p id="vc-dlg-msg">{message}</p>}
        <div className="vc-dlg-actions">
          {cancelText !== null && (
            <button type="button" className="vc-dlg-btn ghost" onClick={() => onAnswer(false)}>{cancelText || "Cancel"}</button>
          )}
          <button type="button" ref={okRef} className={`vc-dlg-btn ${danger ? "danger" : "primary"}`} onClick={() => onAnswer(true)}>
            {confirmText || "OK"}
          </button>
        </div>
      </div>
    </div>
  );
}

function open(props) {
  return new Promise((resolve) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    const onAnswer = (value) => {
      root.unmount();
      host.remove();
      resolve(value);
    };
    root.render(<Dialog {...props} onAnswer={onAnswer} />);
  });
}

/** Ask a yes/no question. Resolves true (confirmed) or false (cancelled / Esc / clicked outside). */
export const confirmDialog = ({ title, message, confirmText = "Yes, continue", cancelText = "Cancel", danger = false, icon } = {}) =>
  open({ title, message, confirmText, cancelText, danger, icon });

/** Show a message with a single OK button. */
export const noticeDialog = ({ title, message, confirmText = "OK", icon } = {}) =>
  open({ title, message, confirmText, cancelText: null, icon }).then(() => undefined);
