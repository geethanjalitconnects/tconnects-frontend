// "Next" / "Previous" on the freelancer pages save unsaved changes first.
//   const nav = useAutoSaveNav(currentValues, save);   // save() → Promise<boolean>
//   nav.markSaved(values)  after loading or saving
//   <button onClick={() => nav.go("/next/page")}>Next</button>
//   <button onClick={() => nav.go("/previous/page", { back: true })}>Previous</button>
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { confirmDialog } from "../../../components/ConfirmDialog";

export default function useAutoSaveNav(values, save) {
  const navigate = useNavigate();
  const saved = useRef(null);
  const [busy, setBusy] = useState(false);
  const snap = (v) => JSON.stringify(v);

  const markSaved = (v = values) => { saved.current = snap(v); };
  const dirty = () => saved.current !== null && snap(values) !== saved.current;

  const go = async (path, { back = false } = {}) => {
    if (busy) return;
    if (!dirty()) return navigate(path);
    setBusy(true);
    const ok = await save();
    setBusy(false);
    if (ok) return navigate(path);
    // Going back with changes that can't be saved yet: let the person choose.
    if (back && (await confirmDialog({
      title: "Leave without saving?",
      message: "Some details on this page aren't valid yet, so your changes can't be saved. Leave anyway and lose them?",
      confirmText: "Leave without saving", cancelText: "Stay and fix", danger: true,
    }))) navigate(path);
  };

  return { go, markSaved, dirty, busy };
}
