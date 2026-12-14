import React, { useState, useEffect } from "react";
import api from "../../../config/api";
import toast from "react-hot-toast";
import "./Freelancer.css";
import { useNavigate } from "react-router-dom";
import { apiMessage } from "./freelancerRules";

export default function FreelancerEducation() {
  const [list, setList] = useState([]);
  const [entry, setEntry] = useState({
    degree: "",
    institution: "",
    start_year: "",
    end_year: "",
  });

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const thisYear = new Date().getFullYear();
  const setField = (k, v) => {
    setEntry((e) => ({ ...e, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const navigate = useNavigate();

  // =====================================
  // 1️⃣ Load saved education
  // =====================================
  useEffect(() => {
    const fetchEducation = async () => {
      try {
        const res = await api.get("/api/profiles/freelancer/education/");
        setList(res.data);
      } catch (error) {
        console.error(error);
        toast.error("Unable to load education records.");
      } finally {
        setLoading(false);
      }
    };

    fetchEducation();
  }, []);

  // =====================================
  // 2️⃣ Add new education
  // =====================================
  const handleAdd = async (e) => {
    e?.preventDefault();

    // Every field is required.
    const errs = {};
    const start = Number(entry.start_year), end = Number(entry.end_year);
    if (!entry.degree.trim()) errs.degree = "Enter your degree.";
    if (!entry.institution.trim()) errs.institution = "Enter your institution.";
    if (!/^\d{4}$/.test(entry.start_year) || start < 1950 || start > thisYear) errs.start_year = `Enter a start year between 1950 and ${thisYear}.`;
    if (!/^\d{4}$/.test(entry.end_year) || end < 1950 || end > thisYear + 6) errs.end_year = `Enter an end year between 1950 and ${thisYear + 6}.`;
    else if (!errs.start_year && end < start) errs.end_year = "The end year can't be before the start year.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error(Object.values(errs)[0]);
      return false;
    }

    let added = false;
    try {
      const res = await api.post("/api/profiles/freelancer/education/", {
        ...entry, degree: entry.degree.trim(), institution: entry.institution.trim(),
        start_year: Number(entry.start_year), end_year: Number(entry.end_year),
      });

      setList((prev) => [...prev, res.data]);

      toast.success("Education added successfully!");
      added = true;

      setEntry({
        degree: "",
        institution: "",
        start_year: "",
        end_year: "",
      });
    } catch (error) {
      console.error(error);
      toast.error(apiMessage(error, "Failed to add education."));
    }
    return added;
  };

  // =====================================
  // 3️⃣ Delete education
  // =====================================
  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/profiles/freelancer/education/${id}/`);

      setList((prev) => prev.filter((item) => item.id !== id));

      toast.success("Education removed.");
    } catch (error) {
      console.error(error);
      toast.error("Unable to delete.");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="fr-page">
      <div className="fr-card">
        <h2 className="fr-title">Education</h2>

        {/* Add Education Form */}
        <form className="fr-form" onSubmit={handleAdd}>
          <div className="fr-row fr-two-col">
            <input
              className="fr-input"
              placeholder="Degree * (e.g., BCom, MBA Finance)"
              value={entry.degree}
              onChange={(e) => setField("degree", e.target.value)}
              required
            />

            <input
              className="fr-input"
              placeholder="Institution * (e.g., Christ University)"
              value={entry.institution}
              onChange={(e) => setField("institution", e.target.value)}
              required
            />
          </div>

          <div className="fr-row fr-two-col">
            <input
              className="fr-input"
              placeholder="Start year * (e.g., 2020)"
              inputMode="numeric"
              maxLength={4}
              value={entry.start_year}
              onChange={(e) => setField("start_year", e.target.value.replace(/\D/g, "").slice(0, 4))}
              required
            />

            <input
              className="fr-input"
              placeholder="End year * (e.g., 2023)"
              inputMode="numeric"
              maxLength={4}
              value={entry.end_year}
              onChange={(e) => setField("end_year", e.target.value.replace(/\D/g, "").slice(0, 4))}
              required
            />
          </div>

          {Object.values(errors).filter(Boolean).map((m) => <p key={m} className="fr-error-text">{m}</p>)}
          <div className="fr-actions">
            <button className="fr-btn fr-btn-primary">Add +</button>
          </div>

          <div className="fr-actions" style={{ marginTop: 12 }}>
            <button type="button" className="fr-btn" onClick={() => navigate('/candidate-dashboard/freelancer/professional-details')}>Previous: Professional Details</button>
            <button type="button" className="fr-btn fr-btn-primary" onClick={async () => {
              // Details typed in the form but not added yet are added automatically.
              const typed = Object.values(entry).some((v) => String(v).trim());
              if (typed && !(await handleAdd())) return;
              if (!typed && !list.length) return toast.error("Add at least one education record before continuing.");
              navigate('/candidate-dashboard/freelancer/availability');
            }}>Next: Availability</button>
          </div>
        </form>

        {/* Saved Education */}
        <div className="fr-section">
          <h3 className="fr-subtitle">Saved Education</h3>

          {list.length === 0 && (
            <p className="fr-muted">No education records added yet.</p>
          )}

          <ul className="fr-list">
            {list.map((it) => (
              <li key={it.id} className="fr-list-item">
                <div>
                  <strong>{it.degree}</strong> — {it.institution} (
                  {it.start_year || "N/A"} — {it.end_year || "N/A"})
                </div>

                <button
                  type="button"
                  className="fr-btn fr-btn-ghost"
                  onClick={() => handleDelete(it.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
