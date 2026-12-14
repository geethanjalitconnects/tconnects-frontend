// Multi-select dropdown for skills: grouped, searchable list; picked skills show as chips.
// Typing a skill that isn't listed offers "Add …" so nothing is lost.
import { useEffect, useMemo, useRef, useState } from "react";
import { RISK_SKILLS } from "../constants/riskSkills";
import "./FormExtras.css";

export default function SkillsSelect({ value = [], onChange, max = 15, invalid = false, placeholder = "Select your skills" }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef(null);
  const input = useRef(null);
  const chosen = useMemo(() => new Set(value.map((s) => s.toLowerCase())), [value]);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const term = q.trim().toLowerCase();
  const groups = Object.entries(RISK_SKILLS)
    .map(([group, items]) => [group, items.filter((s) => !term || s.toLowerCase().includes(term))])
    .filter(([, items]) => items.length);
  const exact = Object.values(RISK_SKILLS).flat().some((s) => s.toLowerCase() === term);
  const full = value.length >= max;

  const toggle = (skill) => {
    if (chosen.has(skill.toLowerCase())) onChange(value.filter((s) => s.toLowerCase() !== skill.toLowerCase()));
    else if (!full) onChange([...value, skill]);
  };
  // Picking from the list clears the search text, so the next search starts fresh.
  const pickFromList = (skill) => {
    toggle(skill);
    if (q) setQ("");
    input.current?.focus();
  };
  const addCustom = () => {
    const s = q.trim().replace(/\s+/g, " ").slice(0, 60);
    if (s && !chosen.has(s.toLowerCase()) && !full) onChange([...value, s]);
    setQ("");
    input.current?.focus();
  };

  return (
    <div className={`fx-skills${open ? " open" : ""}${invalid ? " invalid" : ""}`} ref={box}>
      <div className="fx-skills-control" onClick={() => { setOpen(true); input.current?.focus(); }}>
        {value.map((s) => (
          <span className="fx-chip" key={s}>
            {s}
            <button type="button" aria-label={`Remove ${s}`} onClick={(e) => { e.stopPropagation(); toggle(s); }}>×</button>
          </span>
        ))}
        <input
          ref={input}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); if (q.trim()) addCustom(); }
            if (e.key === "Backspace" && !q && value.length) onChange(value.slice(0, -1));
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={value.length ? "Add more…" : placeholder}
          aria-label="Search skills"
        />
        <i className={`bi bi-chevron-${open ? "up" : "down"} fx-caret`} aria-hidden="true" />
      </div>

      {open && (
        <div className="fx-menu" role="listbox" aria-multiselectable="true">
          {full && <div className="fx-menu-note">You've picked the maximum of {max} skills.</div>}
          {term && !exact && !chosen.has(term) && !full && (
            <button type="button" className="fx-option add" onClick={addCustom}><i className="bi bi-plus-circle" /> Add "{q.trim()}"</button>
          )}
          {groups.map(([group, items]) => (
            <div key={group}>
              <div className="fx-group">{group}</div>
              {items.map((s) => {
                const on = chosen.has(s.toLowerCase());
                return (
                  <button type="button" key={s} role="option" aria-selected={on} className={`fx-option${on ? " on" : ""}`}
                    disabled={!on && full} onMouseDown={(e) => e.preventDefault()} onClick={() => pickFromList(s)}>
                    <i className={`bi ${on ? "bi-check-square-fill" : "bi-square"}`} aria-hidden="true" /> {s}
                  </button>
                );
              })}
            </div>
          ))}
          {!groups.length && !term && <div className="fx-menu-note">No skills found.</div>}
        </div>
      )}
    </div>
  );
}
