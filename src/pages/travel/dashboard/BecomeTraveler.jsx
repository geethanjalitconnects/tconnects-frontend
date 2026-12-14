// Become a traveler: a short, strict verification form. Only what's needed to verify and pay a traveler.
import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AuthContext } from "../../../context/AuthContext";
import { travelApi } from "../../../services/travelApi";
import { apiError } from "../../../services/mentorshipApi";
import { fmtDate } from "../ftUtils";
import MultiSelect from "./MultiSelect";
import useMyDetails from "../../../hooks/useMyDetails";

const UPI_RE = /^[\w.-]{2,64}@[A-Za-z]{2,32}$/;
const PROOF_TYPES = ["application/pdf", "image/jpeg", "image/png"];

const STATUS = {
  draft: ["pencil-square", "Not submitted yet", "Fill in the details below and submit them for verification."],
  pending: ["hourglass-split", "Verification in progress", "VConnects is checking your details. You'll get an email once it's done."],
  verified: ["patch-check-fill", "Verified Risk Professional", "You can post trips and receive work requests."],
  rejected: ["x-octagon", "Not verified", "Fix the points below and submit again."],
  suspended: ["slash-circle", "Suspended", "Your Risk Professional profile is suspended. Contact VConnects support."],
};

const fromProfile = (p) => ({
  headline: p?.headline || "",
  qualifications: p?.qualification_keys || [],
  other_qualification: p?.other_qualification || "",
  years_experience: p?.years_experience ?? "",
  expertise: p?.expertise_keys || [],
  upi_id: p?.upi_id || "",
});

export default function BecomeTraveler({ options, profile, onSaved, onPostTrip }) {
  const { user } = useContext(AuthContext) || {};
  const [form, setForm] = useState(() => fromProfile(profile));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const status = profile?.status || "draft";
  const [icon, title, text] = STATUS[status];
  const locked = status === "suspended";
  const canSubmit = ["draft", "rejected"].includes(status);
  // Pre-fill years of experience from the Profile page when it's still empty here.
  const myDetails = useMyDetails();
  useEffect(() => {
    if (!myDetails || myDetails.years_experience == null || locked) return;
    setForm((f) => (f.years_experience === "" || f.years_experience == null ? { ...f, years_experience: myDetails.years_experience } : f));
  }, [myDetails, locked]);

  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (forSubmit) => {
    const e = {};
    const h = form.headline.trim();
    if (forSubmit || h) {
      if (h.length < 10) e.headline = "Write at least 10 characters, e.g. \"Internal auditor, 8 years in manufacturing\".";
    }
    if (forSubmit && !form.qualifications.length) e.qualifications = "Choose at least one qualification.";
    if (form.qualifications.includes("other") && !form.other_qualification.trim()) e.other_qualification = "Name the other qualification.";
    const y = form.years_experience;
    if ((forSubmit || y !== "") && (y === "" || !Number.isInteger(Number(y)) || Number(y) < 0 || Number(y) > 50)) e.years_experience = "Enter whole years between 0 and 50.";
    if (forSubmit && !form.expertise.length) e.expertise = "Choose at least one area.";
    if (form.upi_id.trim() && !UPI_RE.test(form.upi_id.trim())) e.upi_id = "Enter a valid UPI ID, e.g. name@okhdfcbank.";
    if (forSubmit && !file && !profile?.has_proof) e.proof = "Upload a certificate or proof of experience.";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const pickFile = (f) => {
    if (!f) return;
    if (!PROOF_TYPES.includes(f.type)) return setErrors((e) => ({ ...e, proof: "Use a PDF, JPG or PNG file." }));
    if (f.size > options.max_proof_mb * 1024 * 1024) return setErrors((e) => ({ ...e, proof: `Keep the file under ${options.max_proof_mb} MB.` }));
    setErrors((e) => ({ ...e, proof: undefined }));
    setFile(f);
  };

  const save = async (submit) => {
    if (!validate(submit)) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setBusy(true);
    try {
      let p = await travelApi.saveTraveler({
        headline: form.headline.trim(),
        qualifications: form.qualifications,
        other_qualification: form.other_qualification.trim(),
        years_experience: form.years_experience === "" ? null : Number(form.years_experience),
        expertise: form.expertise,
        upi_id: form.upi_id.trim(),
      });
      if (file) {
        p = await travelApi.uploadProof(file);
        setFile(null);
      }
      if (submit) p = await travelApi.submitTraveler();
      onSaved(p);
      setForm(fromProfile(p));
      toast.success(submit ? "Submitted for verification." : p.status === "pending" && status === "verified" ? "Saved. Changed credentials go back for a quick re-check." : "Saved.");
    } catch (err) {
      toast.error(apiError(err));
      const data = err?.response?.data;
      if (data && typeof data === "object" && !data.detail) setErrors(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, [].concat(v).join(" ")])));
    } finally {
      setBusy(false);
    }
  };

  const field = (key, label, input, hint) => (
    <label className={`mb-field${errors[key] ? " invalid" : ""}`}>
      <span>{label}</span>
      {input}
      {errors[key] ? <em className="ft-err">{errors[key]}</em> : hint && <small>{hint}</small>}
    </label>
  );

  return (
    <div>
      <div className={`ft-status ${status}`}>
        <i className={`bi bi-${icon}`} />
        <div>
          <b>{title}</b>
          <p>{text}{status === "pending" && profile?.submitted_at ? ` Submitted ${fmtDate(profile.submitted_at)}.` : ""}</p>
          {profile?.review_note && <p><b style={{ display: "inline" }}>Note from VConnects:</b> {profile.review_note}</p>}
          {status === "verified" && <button className="mb-btn primary" style={{ marginTop: 10 }} onClick={onPostTrip}><i className="bi bi-plus-lg" /> Post a trip</button>}
        </div>
      </div>

      <form className="mb-panel ft-form" onSubmit={(e) => { e.preventDefault(); save(canSubmit); }} noValidate>
        <div>
          <h3>Risk Professional details</h3>
          <p className="mb-muted" style={{ margin: 0 }}>Only what clients and our verification team need. Your contact details are never shown before a paid booking.</p>
        </div>

        <div className="ft-row">
          {field("name", "Name (from your account)", <input value={user?.full_name || ""} disabled />)}
          {field("email", "Email (from your account)", <input value={user?.email || ""} disabled />)}
        </div>

        {field("headline", "Professional headline *",
          <input value={form.headline} maxLength={120} disabled={locked} placeholder="e.g. Internal auditor, 8 yrs in manufacturing & retail"
            onChange={(e) => set("headline")(e.target.value)} />,
          `${form.headline.length}/120 · shown to clients`)}

        <div className={`mb-field${errors.qualifications ? " invalid" : ""}`}>
          <span>Qualifications *</span>
          <MultiSelect options={options.qualifications} value={form.qualifications} onChange={set("qualifications")} max={8}
            placeholder="Select your qualifications" disabled={locked} invalid={!!errors.qualifications} />
          {errors.qualifications && <em className="ft-err">{errors.qualifications}</em>}
        </div>
        {form.qualifications.includes("other") &&
          field("other_qualification", "Other qualification *",
            <input value={form.other_qualification} maxLength={80} disabled={locked} onChange={(e) => set("other_qualification")(e.target.value)} />)}

        <div className="ft-row">
          {field("years_experience", "Years of experience *",
            <input type="number" min={0} max={50} step={1} inputMode="numeric" value={form.years_experience} disabled={locked}
              onChange={(e) => set("years_experience")(e.target.value)} />)}
          {field("upi_id", "UPI ID for payouts",
            <input value={form.upi_id} maxLength={80} placeholder="name@bank" disabled={locked} onChange={(e) => set("upi_id")(e.target.value)} />,
            "Needed before your first payout. Never shown to clients.")}
        </div>

        <div className={`mb-field${errors.expertise ? " invalid" : ""}`}>
          <span>Areas of expertise * <small style={{ fontWeight: 500 }}>(up to 6)</small></span>
          <MultiSelect options={options.skills} value={form.expertise} onChange={set("expertise")} max={6}
            placeholder="Select up to 6 areas" disabled={locked} invalid={!!errors.expertise} />
          {errors.expertise && <em className="ft-err">{errors.expertise}</em>}
        </div>

        <div className={`mb-field${errors.proof ? " invalid" : ""}`}>
          <span>Proof document *</span>
          <label className="ft-file">
            <i className="bi bi-file-earmark-arrow-up" />
            <span style={{ flex: 1 }}>
              {file ? file.name : profile?.proof_name ? `Uploaded: ${profile.proof_name}` : "Certificate, membership card or experience letter"}
            </span>
            <span className="mb-btn">{file || profile?.has_proof ? "Replace" : "Choose file"}</span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={locked}
              onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {errors.proof ? <em className="ft-err">{errors.proof}</em> : <small>PDF, JPG or PNG, up to {options.max_proof_mb} MB. Seen only by the VConnects verification team.</small>}
        </div>

        {status === "verified" && (
          <div className="mb-alert warn" style={{ margin: 0 }}>
            <i className="bi bi-info-circle" />
            <span>Changing qualifications, experience or the proof document sends your profile back for a quick re-check.</span>
          </div>
        )}

        {!locked && (
          <div className="mb-actions" style={{ justifyContent: "flex-end" }}>
            {canSubmit && <button type="button" className="mb-btn" disabled={busy} onClick={() => save(false)}>Save draft</button>}
            <button type="submit" className="mb-btn primary" disabled={busy}>
              {busy ? "Saving…" : canSubmit ? "Submit for verification" : "Save changes"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
