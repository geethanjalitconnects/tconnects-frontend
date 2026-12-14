// City search for the Location field. Suggestions come from our backend
// (GET /api/profiles/places/cities/), which calls Google, so no Google key is ever in the website.
// If the backend has no key or Google is down, this is simply a normal text box.
import { useEffect, useRef, useState } from "react";
import api from "../config/api";
import "./FormExtras.css";

const newSession = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function LocationAutocomplete({ value, onChange, invalid = false, placeholder = "Start typing your city", inputClassName = "cd-input" }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const enabled = useRef(true); // turns off if the backend says city search isn't set up
  const session = useRef(newSession());
  const timer = useRef(null);
  const last = useRef(0);
  const box = useRef(null);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => { document.removeEventListener("mousedown", close); clearTimeout(timer.current); };
  }, []);

  const search = (text) => {
    clearTimeout(timer.current);
    if (!enabled.current || text.trim().length < 2) { setItems([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      const id = ++last.current;
      setLoading(true);
      try {
        const res = await api.get("/api/profiles/places/cities/", { params: { q: text.trim(), session: session.current } });
        if (id !== last.current) return; // an older answer arrived late
        if (res.data?.enabled === false) enabled.current = false;
        const list = res.data?.results || [];
        setItems(list);
        setActive(-1);
        setOpen(list.length > 0);
      } catch {
        if (id === last.current) { setItems([]); setOpen(false); }
      } finally {
        if (id === last.current) setLoading(false);
      }
    }, 300);
  };

  const pick = (it) => {
    onChange(it.label);
    setItems([]);
    setOpen(false);
    session.current = newSession();
  };

  return (
    <div className="fx-loc" ref={box}>
      <div className="fx-loc-field">
        <i className={`bi ${loading ? "bi-arrow-repeat fx-spin" : "bi-geo-alt"}`} aria-hidden="true" />
        <input
          type="text"
          className={`${inputClassName}${invalid ? " fx-invalid" : ""}`}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={120}
          onChange={(e) => { onChange(e.target.value); search(e.target.value); }}
          onFocus={() => items.length && setOpen(true)}
          onKeyDown={(e) => {
            if (!open || !items.length) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
            if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(items[active]); }
            if (e.key === "Escape") setOpen(false);
          }}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
        />
      </div>
      {open && items.length > 0 && (
        <div className="fx-menu" role="listbox">
          {items.map((it, i) => (
            <button type="button" key={it.id} role="option" aria-selected={i === active}
              className={`fx-option loc${i === active ? " on" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(it)}>
              <i className="bi bi-geo-alt-fill" aria-hidden="true" />
              <span><b>{it.main}</b>{it.sub && <small>{it.sub}</small>}</span>
            </button>
          ))}
          <div className="fx-powered">Powered by Google</div>
        </div>
      )}
    </div>
  );
}
