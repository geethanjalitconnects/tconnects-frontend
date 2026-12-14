// Post an Internship — every field is required (checked here and again by the backend).
import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import api from "../../../config/api";
import "../RecruiterDashboard.css";
import InternshipForm, { EMPTY_INTERNSHIP, internshipPayload, validateInternship } from "./InternshipForm";
import { focusFirstError, serverErrors } from "../utils/recruiterForm";

export default function PostInternship() {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_INTERNSHIP);
  const [errors, setErrors] = useState({});
  const [company, setCompany] = useState(null);

  useEffect(() => {
    api.get("/api/profiles/recruiter/company/")
      .then((res) => {
        setCompany(res.data);
        // start from the company's city; the recruiter can change it
        setForm((p) => (p.location ? p : { ...p, location: res.data.company_location || "" }));
      })
      .catch(() => setCompany({}));
  }, []);

  const handleSubmit = async () => {
    const e = validateInternship(form);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(`Please complete ${Object.keys(e).length === 1 ? "the highlighted field" : `the ${Object.keys(e).length} highlighted fields`}.`);
      focusFirstError(e);
      return;
    }
    if (company && !company.company_name) {
      toast.error("Add your company name in Profile → Company Profile first.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/internships/create/", { ...internshipPayload(form, company?.company_name), is_active: true });
      toast.success("Internship posted successfully!");
      setTimeout(() => { window.location.href = "/recruiter-dashboard/jobs/manage-internships"; }, 900);
    } catch (err) {
      const { fields, summary } = serverErrors(err, { full_description: "description" });
      setErrors(fields);
      focusFirstError(fields);
      toast.error(summary);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rd-postjob-page">
      <h2 className="rd-page-title">Post an Internship</h2>
      <p className="rd-page-subtitle">All fields are required to publish the internship.</p>

      <div className="rd-profile-card">
        <h3 className="rd-card-title">Internship Details</h3>
        <InternshipForm form={form} setForm={setForm} errors={errors} setErrors={setErrors} />
      </div>

      <button className="rd-save-btn" disabled={saving} onClick={handleSubmit}>
        {saving ? "Posting..." : "Post Internship"}
      </button>
    </div>
  );
}
