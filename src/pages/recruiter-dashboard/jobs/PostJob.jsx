// Post a Job — every field is required (checked here and again by the backend).
import React, { useState } from "react";
import { toast } from "react-hot-toast";
import api from "../../../config/api";
import "../RecruiterDashboard.css";
import JobForm, { EMPTY_JOB, jobPayload, validateJob } from "./JobForm";
import RequiredField from "../utils/RequiredField";
import { focusFirstError, serverErrors, today } from "../utils/recruiterForm";

export default function PostJob() {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_JOB);
  const [errors, setErrors] = useState({});
  const [schedule, setSchedule] = useState({ post_type: "Post Now", schedule_date: "", schedule_time: "" });
  const later = schedule.post_type === "Schedule for later";

  const setS = (e) => {
    setSchedule((p) => ({ ...p, [e.target.name]: e.target.value }));
    setErrors((p) => { const n = { ...p }; delete n[e.target.name]; return n; });
  };

  const handleSubmit = async () => {
    const e = validateJob(form);
    if (later) {
      if (!schedule.schedule_date) e.schedule_date = "Pick the date to publish.";
      if (!schedule.schedule_time) e.schedule_time = "Pick the time to publish.";
      if (schedule.schedule_date && schedule.schedule_time && new Date(`${schedule.schedule_date}T${schedule.schedule_time}:00`) <= new Date()) {
        e.schedule_time = "The scheduled time must be in the future.";
      }
    }
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(`Please complete ${Object.keys(e).length === 1 ? "the highlighted field" : `the ${Object.keys(e).length} highlighted fields`}.`);
      focusFirstError(e);
      return;
    }

    setSaving(true);
    try {
      const scheduled_at = later ? new Date(`${schedule.schedule_date}T${schedule.schedule_time}:00`).toISOString() : null;
      await api.post("/api/jobs/create/", { ...jobPayload(form), scheduled_at });
      toast.success(scheduled_at ? `Job scheduled for ${new Date(scheduled_at).toLocaleString("en-IN")}` : "Job posted successfully!");
      window.location.href = "/recruiter-dashboard/jobs/manage-jobs";
    } catch (err) {
      const { fields, summary } = serverErrors(err);
      setErrors(fields);
      focusFirstError(fields);
      toast.error(summary);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rd-postjob-page">
      <h2 className="rd-page-title">Post a Job</h2>
      <p className="rd-page-subtitle">All fields are required to publish a new job opening.</p>

      <div className="rd-profile-card">
        <h3 className="rd-card-title">Job Details</h3>
        <JobForm form={form} setForm={setForm} errors={errors} setErrors={setErrors} />
      </div>

      <div className="rd-schedule-card">
        <h3 className="rd-card-title">Schedule Job</h3>
        <p className="rd-schedule-info">You can post the job immediately or schedule it for a later date.</p>
        <div className="rd-grid">
          <RequiredField label="Post Job" name="post_type">
            <select id="rf-post_type" className="rd-input" name="post_type" value={schedule.post_type} onChange={setS}>
              <option>Post Now</option>
              <option>Schedule for later</option>
            </select>
          </RequiredField>
          <div className="rd-form-group">
            <label className="rd-label" htmlFor="rf-schedule_date">Schedule Date{later && <span style={{ color: "#d6334d" }}> *</span>}</label>
            <input id="rf-schedule_date" type="date" className={`rd-input${errors.schedule_date ? " fx-invalid" : ""}`} name="schedule_date"
              value={schedule.schedule_date} onChange={setS} disabled={!later} min={today()} />
            {errors.schedule_date && <div className="fx-error">{errors.schedule_date}</div>}
          </div>
          <div className="rd-form-group">
            <label className="rd-label" htmlFor="rf-schedule_time">Schedule Time{later && <span style={{ color: "#d6334d" }}> *</span>}</label>
            <input id="rf-schedule_time" type="time" className={`rd-input${errors.schedule_time ? " fx-invalid" : ""}`} name="schedule_time"
              value={schedule.schedule_time} onChange={setS} disabled={!later} />
            {errors.schedule_time && <div className="fx-error">{errors.schedule_time}</div>}
          </div>
        </div>
      </div>

      <button className="rd-save-btn" disabled={saving} onClick={handleSubmit}>
        {saving ? "Posting..." : later ? "Schedule Job" : "Post Job"}
      </button>
    </div>
  );
}
