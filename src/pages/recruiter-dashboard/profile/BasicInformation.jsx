// Recruiter → Profile → Basic Information. Every field is required; the name is editable
// (it also updates the account name), the login email can't be changed, phone is +91 + 10 digits.
import React, { useEffect, useState } from "react";
import api from "../../../config/api";
import { toast } from "react-hot-toast";
import "../RecruiterDashboard.css";
import RequiredField from "../utils/RequiredField";
import { focusFirstError, isLinkedIn, serverErrors, tenDigits, validMobile } from "../utils/recruiterForm";

const FIELD_MAP = { full_name: "full_name", phone_number: "phone", position_in_company: "position", linkedin_profile: "linkedin_url" };

export default function BasicInformation() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", position: "", linkedin_url: "" });

  useEffect(() => {
    (async () => {
      try {
        const [userRes, profileRes] = await Promise.all([api.get("/api/auth/me/"), api.get("/api/profiles/recruiter/basic/")]);
        const next = {
          full_name: profileRes.data.full_name || userRes.data.full_name || "",
          email: userRes.data.email || "",
          phone: tenDigits(profileRes.data.phone_number),
          position: profileRes.data.position_in_company || "",
          linkedin_url: profileRes.data.linkedin_profile || "",
        };
        setForm(next);
        setSaved(next);
      } catch (err) {
        toast.error("Couldn't load your profile. Refresh the page to try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => { const n = { ...p }; delete n[k]; return n; });
  };

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = "Enter your full name.";
    else if (form.full_name.trim().length < 2) e.full_name = "Name looks too short.";
    if (!form.phone) e.phone = "Enter your 10-digit mobile number.";
    else if (!validMobile(form.phone)) e.phone = "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.";
    if (!form.position.trim()) e.position = "Enter your position or role.";
    if (!form.linkedin_url.trim()) e.linkedin_url = "Enter your LinkedIn profile URL.";
    else if (!isLinkedIn(form.linkedin_url)) e.linkedin_url = "Enter a LinkedIn URL, e.g. https://www.linkedin.com/in/your-name";
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { focusFirstError(e); toast.error("Please complete the highlighted fields."); return; }
    if (saved && JSON.stringify(saved) === JSON.stringify(form)) { toast("No changes made."); return; }

    setSaving(true);
    try {
      const res = await api.patch("/api/profiles/recruiter/basic/", {
        full_name: form.full_name.trim(),
        phone_number: `+91${form.phone}`,
        position_in_company: form.position.trim(),
        linkedin_profile: form.linkedin_url.trim(),
      });
      const next = { ...form, full_name: res.data.full_name || form.full_name.trim() };
      setForm(next);
      setSaved(next);
      toast.success("Profile updated successfully!");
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

  const cls = (k) => `rd-input${errors[k] ? " fx-invalid" : ""}`;

  return (
    <div className="rd-basic-info-page">
      <h2 className="rd-page-title">Profile Information</h2>
      <p className="rd-page-subtitle">All fields are required. Keep your details updated so candidates can reach you.</p>

      <div className="rd-profile-card">
        <div className="rd-grid">
          <RequiredField label="Full Name" name="full_name" error={errors.full_name}>
            <input id="rf-full_name" type="text" className={cls("full_name")} value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)} placeholder="Your full name" maxLength={120} autoComplete="name" />
          </RequiredField>

          <div className="rd-form-group">
            <label className="rd-label">Company Email</label>
            <input type="email" className="rd-input rd-disabled" value={form.email} disabled />
            <div style={{ marginTop: 6, fontSize: 12.5, color: "#5f7d88" }}>Your login email can't be changed.</div>
          </div>

          <RequiredField label="Phone Number" name="phone" error={errors.phone}>
            <div className={`fx-phone${errors.phone ? " invalid" : ""}`}>
              <span className="fx-phone-cc">+91</span>
              <input id="rf-phone" type="tel" inputMode="numeric" value={form.phone} maxLength={10} placeholder="98765 43210" autoComplete="tel-national"
                onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} aria-label="10-digit mobile number" />
            </div>
          </RequiredField>

          <RequiredField label="Position / Role" name="position" error={errors.position}>
            <input id="rf-position" type="text" className={cls("position")} value={form.position}
              onChange={(e) => set("position", e.target.value)} placeholder="Recruiter, HR Manager, Talent Acquisition…" />
          </RequiredField>

          <RequiredField label="LinkedIn Profile URL" name="linkedin_url" error={errors.linkedin_url} full>
            <input id="rf-linkedin_url" type="url" className={cls("linkedin_url")} value={form.linkedin_url}
              onChange={(e) => set("linkedin_url", e.target.value)} placeholder="https://www.linkedin.com/in/username" />
          </RequiredField>
        </div>

        <button className="rd-save-btn" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
