// Label with a red * and an error line underneath; wraps any input.
import "../../../components/FormExtras.css";

export default function RequiredField({ label, name, error, full = false, hint, children }) {
  return (
    <div className={`rd-form-group${full ? " rd-full" : ""}`}>
      <label className="rd-label" htmlFor={`rf-${name}`}>
        {label} <span style={{ color: "#d6334d" }} aria-hidden="true">*</span>
      </label>
      {children}
      {error ? (
        <div className="fx-error" role="alert">{error}</div>
      ) : hint ? (
        <div style={{ marginTop: 6, fontSize: 12.5, color: "#5f7d88" }}>{hint}</div>
      ) : null}
    </div>
  );
}
