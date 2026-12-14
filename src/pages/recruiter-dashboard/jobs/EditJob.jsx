// Edit Job — same required fields as Post Job.
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../../config/api";
import "../RecruiterDashboard.css";
import JobForm, { EMPTY_JOB, jobPayload, jobToForm, validateJob } from "./JobForm";
import { focusFirstError, serverErrors } from "../utils/recruiterForm";

export default function EditJob() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_JOB);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api.get(`/api/jobs/${id}/`)
      .then((res) => setForm(jobToForm(res.data.results ? res.data.results : res.data)))
      .catch(() => toast.error("Couldn't load this job."))
      .finally(() => setLoaded(true));
  }, [id]);

  const handleSubmit = async () => {
    const e = validateJob(form, { isNew: false });
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(`Please complete ${Object.keys(e).length === 1 ? "the highlighted field" : `the ${Object.keys(e).length} highlighted fields`}.`);
      focusFirstError(e);
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/api/jobs/${id}/update/`, jobPayload(form));
      toast.success("Job updated successfully!");
      setTimeout(() => { window.location.href = "/recruiter-dashboard/jobs/manage-jobs"; }, 900);
    } catch (err) {
      const { fields, summary } = serverErrors(err);
      setErrors(fields);
      focusFirstError(fields);
      toast.error(summary);
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <div className="rd-loading">Loading job...</div>;

  return (
    <div className="rd-postjob-page">
      <h2 className="rd-page-title">Edit Job</h2>
      <p className="rd-page-subtitle">All fields are required. Change what you need and save.</p>

      <div className="rd-profile-card">
        <h3 className="rd-card-title">Job Details</h3>
        <JobForm form={form} setForm={setForm} errors={errors} setErrors={setErrors} />
      </div>

      <button className="rd-save-btn" disabled={saving} onClick={handleSubmit}>
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}
