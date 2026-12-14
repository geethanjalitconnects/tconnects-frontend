// Freelancer → Professional details. All fields required; bio up to 100 words.
// Empty fields are pre-filled from the Profile page (skills → expertise, experience level → years).
import React, { useState, useEffect } from "react";
import api from "../../../config/api";
import toast from "react-hot-toast";
import "./Freelancer.css";
import "../../../components/FormExtras.css";
import { useNavigate } from "react-router-dom";
import useMyDetails from "../../../hooks/useMyDetails";
import useAutoSaveNav from "./useAutoSaveNav";
import { apiMessage, BIO_MAX_WORDS, fieldErrors, wordCount } from "./freelancerRules";

const CATEGORIES = [
  "Risk Management", "Credit Risk", "Market Risk", "Operational Risk", "Fraud Risk & Investigation", "AML / KYC",
  "Internal Audit", "Compliance & Regulatory", "Information Security / Cyber Risk", "Business Continuity",
  "Security & Loss Prevention", "Insurance & Actuarial", "Forensic Accounting", "Vendor / Third-Party Risk", "Other",
];

export default function FreelancerProfessionalDetails() {
  const [data, setData] = useState({ area_of_expertise: "", years_of_experience: "", job_category: "", professional_bio: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const myDetails = useMyDetails();
  const editable = { ...data, area_of_expertise: data.area_of_expertise.trim(), job_category: data.job_category.trim(), professional_bio: data.professional_bio.trim() };
  const nav = useAutoSaveNav(editable, () => handleSave());

  useEffect(() => {
    (async () => {
      try {
        const { data: d } = await api.get("/api/profiles/freelancer/professional-details/");
        // The API answers with short names (expertise / experience / categories / bio).
        const loaded = {
          area_of_expertise: d.expertise ?? d.area_of_expertise ?? "",
          years_of_experience: (d.experience ?? d.years_of_experience ?? "") === null ? "" : String(d.experience ?? d.years_of_experience ?? ""),
          job_category: d.categories ?? d.job_category ?? "",
          professional_bio: d.bio ?? d.professional_bio ?? "",
        };
        setData(loaded);
        nav.markSaved({ ...loaded, area_of_expertise: loaded.area_of_expertise.trim(), job_category: loaded.job_category.trim(), professional_bio: loaded.professional_bio.trim() });
      } catch {
        toast.error("Unable to load professional details.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading || !myDetails) return;
    setData((d) => ({
      ...d,
      area_of_expertise: d.area_of_expertise || (myDetails.skills || []).slice(0, 4).join(", "),
      years_of_experience: d.years_of_experience !== "" ? d.years_of_experience : myDetails.years_experience == null ? "" : String(myDetails.years_experience),
    }));
  }, [loading, myDetails]);

  const set = (k, v) => {
    setData((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const words = wordCount(data.professional_bio);

  const validate = () => {
    const e = {};
    if (data.area_of_expertise.trim().length < 2) e.area_of_expertise = "Enter your area of expertise.";
    const y = data.years_of_experience;
    if (y === "" || !/^\d{1,2}$/.test(y) || Number(y) > 50) e.years_of_experience = "Enter your years of experience (0–50).";
    if (!data.job_category.trim()) e.job_category = "Choose your job category.";
    if (!words) e.professional_bio = "Write a short professional bio.";
    else if (words > BIO_MAX_WORDS) e.professional_bio = `Keep your bio to ${BIO_MAX_WORDS} words (now ${words}).`;
    return e;
  };

  const handleSave = async (ev) => {
    ev?.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { toast.error(Object.values(e)[0]); return false; }
    let ok = false;
    setSaving(true);
    try {
      await api.patch("/api/profiles/freelancer/professional-details/", {
        area_of_expertise: data.area_of_expertise.trim(),
        years_of_experience: Number(data.years_of_experience),
        job_category: data.job_category.trim(),
        professional_bio: data.professional_bio.trim(),
      });
      toast.success("Professional details updated successfully!");
      nav.markSaved(editable);
      ok = true;
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors({ area_of_expertise: fe.expertise, years_of_experience: fe.experience, job_category: fe.categories, professional_bio: fe.bio });
      toast.error(apiMessage(err, "Unable to update details."));
    }
    setSaving(false);
    return ok;
  };

  if (loading) return <p>Loading...</p>;
  const Err = ({ k }) => (errors[k] ? <p className="fr-error-text">{errors[k]}</p> : null);
  const cls = (k, base = "fr-input") => `${base}${errors[k] ? " fr-input-error" : ""}`;

  return (
    <div className="fr-page">
      <form className="fr-card fr-form" onSubmit={handleSave} noValidate>
        <h2 className="fr-title">Professional Details</h2>

        <div className="fr-row">
          <label className="fr-label" htmlFor="pd-exp">Area of expertise *</label>
          <input id="pd-exp" value={data.area_of_expertise} onChange={(e) => set("area_of_expertise", e.target.value)} className={cls("area_of_expertise")}
            placeholder="e.g. Fraud investigation, KYC / AML, internal audit" maxLength={255} />
          <Err k="area_of_expertise" />
        </div>

        <div className="fr-row fr-two-col">
          <div>
            <label className="fr-label" htmlFor="pd-years">Years of experience *</label>
            <input id="pd-years" inputMode="numeric" value={data.years_of_experience} maxLength={2}
              onChange={(e) => set("years_of_experience", e.target.value.replace(/\D/g, "").slice(0, 2))}
              className={cls("years_of_experience")} placeholder="e.g. 3" />
            <Err k="years_of_experience" />
          </div>
          <div>
            <label className="fr-label" htmlFor="pd-cat">Job category *</label>
            <select id="pd-cat" value={data.job_category} onChange={(e) => set("job_category", e.target.value)} className={cls("job_category")}>
              <option value="">Select a category</option>
              {[...CATEGORIES, ...(data.job_category && !CATEGORIES.includes(data.job_category) ? [data.job_category] : [])].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <Err k="job_category" />
          </div>
        </div>

        <div className="fr-row">
          <label className="fr-label" htmlFor="pd-bio">Professional bio *</label>
          <textarea id="pd-bio" value={data.professional_bio} onChange={(e) => set("professional_bio", e.target.value)}
            className={cls("professional_bio", "fr-textarea")} rows={6}
            placeholder="What you do best, the kind of risk projects you take on and the results you deliver." />
          <div className="fx-hint">
            <span>Up to {BIO_MAX_WORDS} words.</span>
            <span className={words > BIO_MAX_WORDS ? "over" : ""}>{words} / {BIO_MAX_WORDS} words</span>
          </div>
          <Err k="professional_bio" />
        </div>

        <div className="fr-actions">
          <button className="fr-btn fr-btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </div>
        <div className="fr-actions" style={{ marginTop: 12 }}>
          <button type="button" className="fr-btn" onClick={() => nav.go("/candidate-dashboard/freelancer/basic-information", { back: true })}>Previous: Basic Info</button>
          <button type="button" className="fr-btn fr-btn-primary" disabled={nav.busy} onClick={() => nav.go("/candidate-dashboard/freelancer/education")}>{nav.busy ? "Saving…" : "Next: Education"}</button>
        </div>
      </form>
    </div>
  );
}
