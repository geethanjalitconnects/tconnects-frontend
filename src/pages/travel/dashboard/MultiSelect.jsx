// Multi-select dropdown: a field showing the chosen items, opening a checkbox list.
import { useEffect, useId, useRef, useState } from "react";

export default function MultiSelect({ options, value, onChange, max, placeholder = "Select", disabled, invalid }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const labelOf = (v) => options.find((o) => o.value === v)?.label || v;
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const full = max && value.length >= max;
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;

  return (
    <div className={`ft-ms${open ? " open" : ""}${invalid ? " invalid" : ""}${disabled ? " disabled" : ""}`} ref={boxRef}>
      <button
        type="button"
        className="ft-ms-field"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        {value.length ? (
          <span className="ft-ms-tags">
            {value.map((v) => (
              <span className="ft-ms-tag" key={v}>
                {labelOf(v)}
                {!disabled && (
                  <i
                    className="bi bi-x"
                    role="button"
                    aria-label={`Remove ${labelOf(v)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(v);
                    }}
                  />
                )}
              </span>
            ))}
          </span>
        ) : (
          <span className="ft-ms-placeholder">{placeholder}</span>
        )}
        <i className="bi bi-chevron-down ft-ms-arrow" />
      </button>

      {open && (
        <div className="ft-ms-panel">
          {options.length > 8 && (
            <input className="ft-ms-search" type="search" autoFocus placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
          )}
          <ul id={listId} role="listbox" aria-multiselectable="true">
            {shown.map((o) => {
              const on = value.includes(o.value);
              const off = !on && full;
              return (
                <li key={o.value} role="option" aria-selected={on}>
                  <label className={`ft-ms-option${off ? " off" : ""}`}>
                    <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(o.value)} />
                    <span>{o.label}</span>
                  </label>
                </li>
              );
            })}
            {!shown.length && <li className="ft-ms-none">No match</li>}
          </ul>
          <div className="ft-ms-foot">
            <span>{max ? `${value.length}/${max} selected` : `${value.length} selected`}</span>
            <button type="button" className="mb-btn primary" onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
