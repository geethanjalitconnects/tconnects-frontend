// Recruiter → Profile → Company Profile. Every field is required; location uses Google suggestions.
import React, { useEffect, useState } from "react";
import api from "../../../config/api";
import { toast } from "react-hot-toast";
import "../RecruiterDashboard.css";
import LocationAutocomplete from "../../../components/LocationAutocomplete";
import RequiredField from "../utils/RequiredField";
import { focusFirstError, isUrl, serverErrors } from "../utils/recruiterForm";

const FIELD_MAP = { company_name: "companyName", industry_category: "industry", company_size: "size", company_location: "location", company_website: "website", about_company: "about" };

export default function CompanyProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({ companyName: "", industry: "", size: "", location: "", website: "", about: "" });

  useEffect(() => {
    api.get("/api/profiles/recruiter/company/")
      .then((res) => {
        const next = {
          companyName: res.data.company_name || "",
          industry: res.data.industry_category || "",
          size: res.data.company_size || "",
          location: res.data.company_location || "",
          website: res.data.company_website || "",
          about: res.data.about_company || "",
        };
        setForm(next);
        setSaved(next);
      })
      .catch(() => toast.error("Couldn't load your company profile. Refresh the page to try again."))
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => { const n = { ...p }; delete n[k]; return n; });
  };
  const onChange = (e) => set(e.target.name, e.target.value);

  const validate = () => {
    const e = {};
    if (!form.companyName.trim()) e.companyName = "Enter the company name.";
    if (!form.industry.trim()) e.industry = "Enter the industry.";
    if (!form.size.trim()) e.size = "Enter the company size.";
    if (!form.location.trim()) e.location = "Enter the company location.";
    if (!form.website.trim()) e.website = "Enter the company website.";
    else if (!isUrl(form.website)) e.website = "Enter a full website address, e.g. https://company.com";
    if (!form.about.trim()) e.about = "Write a short description of the company.";
    else if (form.about.trim().length < 30) e.about = "Write at least 30 characters.";
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { focusFirstError(e); toast.error("Please complete the highlighted fields."); return; }
    if (saved && JSON.stringify(saved) === JSON.stringify(form)) { toast("No changes made."); return; }
    setSaving(true);
    try {
      await api.patch("/api/profiles/recruiter/company/", {
        company_name: form.companyName.trim(),
        industry_category: form.industry,
        company_size: form.size,
        company_location: form.location.trim(),
        company_website: form.website.trim(),
        about_company: form.about.trim(),
      });
      setSaved(form);
      toast.success("Company profile updated successfully!");
    } catch (err) {
      const { fields, summary } = serverErrors(err, FIELD_MAP);
      setErrors(fields);
      focusFirstError(fields);
      toast.error(summary);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="rd-loading">Loading...</div>;

  const cls = (k, base = "rd-input") => `${base}${errors[k] ? " fx-invalid" : ""}`;

  return (
    <div className="rd-company-profile-page">
      <h2 className="rd-page-title">Company Profile</h2>
      <p className="rd-page-subtitle">All fields are required. Candidates see this on your jobs and internships.</p>

      <div className="rd-profile-card">
        <div className="rd-grid">
          <RequiredField label="Company Name" name="companyName" error={errors.companyName}>
            <input id="rf-companyName" type="text" name="companyName" value={form.companyName} onChange={onChange} className={cls("companyName")} placeholder="Enter company name" />
          </RequiredField>

          <RequiredField label="Industry Category" name="industry" error={errors.industry}>
            <input id="rf-industry" type="text" name="industry" value={form.industry} onChange={onChange} className={cls("industry")} placeholder="Finance, Banking, Technology, etc." />
          </RequiredField>

          <RequiredField label="Company Size" name="size" error={errors.size}>
            <input id="rf-size" type="text" name="size" value={form.size} onChange={onChange} className={cls("size")} placeholder="e.g. 50–200 employees" />
          </RequiredField>

          <RequiredField label="Company Location" name="location" error={errors.location}>
            <div id="rf-location">
              <LocationAutocomplete value={form.location} onChange={(v) => set("location", v)} invalid={!!errors.location}
                placeholder="Start typing a city" inputClassName="rd-input" />
            </div>
          </RequiredField>

          <RequiredField label="Company Website" name="website" error={errors.website}>
            <input id="rf-website" type="url" name="website" value={form.website} onChange={onChange} className={cls("website")} placeholder="https://companysite.com" />
          </RequiredField>

          <RequiredField label="About Company" name="about" error={errors.about} full>
            <textarea id="rf-about" name="about" value={form.about} onChange={onChange} className={cls("about", "rd-textarea")} placeholder="Write a brief description about your company..." />
          </RequiredField>
        </div>

        <button className="rd-save-btn" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Company Profile"}
        </button>
      </div>
    </div>
  );
}
