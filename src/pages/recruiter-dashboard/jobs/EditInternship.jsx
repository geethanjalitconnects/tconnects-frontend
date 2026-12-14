// Edit Internship — same required fields as Post Internship.
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../../config/api";
import "../RecruiterDashboard.css";
import InternshipForm, { EMPTY_INTERNSHIP, internshipPayload, internshipToForm, validateInternship } from "./InternshipForm";
import { focusFirstError, serverErrors } from "../utils/recruiterForm";

export default function EditInternship() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_INTERNSHIP);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api.get(`/api/internships/${id}/`)
      .then((res) => setForm(internshipToForm(res.data)))
      .catch(() => toast.error("Couldn't load this internship."))
      .finally(() => setLoaded(true));
  }, [id]);

  const handleSave = async () => {
    const e = validateInternship(form, { isNew: false });
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(`Please complete ${Object.keys(e).length === 1 ? "the highlighted field" : `the ${Object.keys(e).length} highlighted fields`}.`);
      focusFirstError(e);
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/api/internships/${id}/update/`, internshipPayload(form));
      toast.success("Internship updated successfully!");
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

  if (!loaded) return <div className="rd-loading">Loading internship...</div>;

  return (
    <div className="rd-postjob-page">
      <h2 className="rd-page-title">Edit Internship</h2>
      <p className="rd-page-subtitle">All fields are required. Change what you need and save.</p>

      <div className="rd-profile-card">
        <h3 className="rd-card-title">Internship Details</h3>
        <InternshipForm form={form} setForm={setForm} errors={errors} setErrors={setErrors} />
      </div>

      <button className="rd-save-btn" disabled={saving} onClick={handleSave}>
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}
