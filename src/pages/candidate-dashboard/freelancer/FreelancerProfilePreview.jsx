import React, { useEffect, useState } from "react";
import api from "../../../config/api";
import toast from "react-hot-toast";
import "./Freelancer.css";
import { useNavigate } from "react-router-dom";
import { confirmDialog } from "../../../components/ConfirmDialog";
import { apiMessage } from "./freelancerRules";

const BASE = "/candidate-dashboard/freelancer";
const SECTIONS = {
  basic: `${BASE}/basic-information`,
  professional: `${BASE}/professional-details`,
  education: `${BASE}/education`,
  availability: `${BASE}/availability`,
  payment: `${BASE}/payment-method`,
  social: `${BASE}/social-links`,
};

/** Section heading with an Edit link that opens that section's page. */
function SectionHead({ title, to, onEdit }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
      <h4 className="fr-section-title">{title}</h4>
      <button type="button" className="fr-btn fr-btn-secondary" style={{ padding: "4px 12px", fontSize: 13 }} onClick={() => onEdit(to)} aria-label={`Edit ${title}`}>
        <i className="bi bi-pencil" /> Edit
      </button>
    </div>
  );
}

export default function FreelancerProfilePreview() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState({
    basic: {},
    professional: {},
    education: [],
    availability: {},
    payments: [],
    social: {},
    ratings: [],
    badges: []
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get("/api/profiles/freelancer/preview/");

        setData({
          basic: res.data.basic || {},
          professional: res.data.professional || {},
          education: Array.isArray(res.data.education) ? res.data.education : [],
          availability: res.data.availability || {},
          payments: Array.isArray(res.data.payments) ? res.data.payments : [],
          social: res.data.social || {},
          ratings: Array.isArray(res.data.ratings) ? res.data.ratings : [],
          badges: Array.isArray(res.data.badges) ? res.data.badges : []
        });
      } catch (error) {
        console.error(error);
        toast.error("Unable to load profile preview.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const setPublished = (v) => setData((prev) => ({ ...prev, basic: { ...prev.basic, is_published: v } }));

  const publishProfile = async () => {
    setBusy(true);
    try {
      await api.post("/api/profiles/freelancer/publish/");
      setPublished(true);
      toast.success("Your profile is now published!");
    } catch (error) {
      toast.error(apiMessage(error, "Failed to publish profile."));
    } finally {
      setBusy(false);
    }
  };

  const unpublishProfile = async () => {
    if (!(await confirmDialog({ title: "Unpublish your profile?", message: "Recruiters won't see you until you publish again. Your details stay saved.", confirmText: "Unpublish", cancelText: "Keep it live" }))) return;
    setBusy(true);
    try {
      await api.patch("/api/profiles/freelancer/basic/", { is_published: false });
      setPublished(false);
      toast.success("Your profile is hidden from recruiters.");
    } catch (error) {
      toast.error(apiMessage(error, "Failed to unpublish profile."));
    } finally {
      setBusy(false);
    }
  };

  // Edits save straight to the live profile; nothing needs re-publishing.
  const editSection = (to) => navigate(to);

  // ⭐ DELETE FREELANCER PROFILE
  const deleteProfile = async () => {
    if (!(await confirmDialog({ title: "Delete your freelancer profile?", message: "Recruiters will no longer find you. This can't be undone.", confirmText: "Delete profile", danger: true }))) {
      return;
    }

    try {
      await api.delete("/api/profiles/freelancer/delete/");
      toast.success("Freelancer profile deleted successfully.");

      // optional redirect
      window.location.href = "/candidate-dashboard/overview";
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete profile.");
    }
  };

  if (loading) return <p>Loading...</p>;

  const basic = data.basic || {};
  const professional = data.professional || {};
  const availability = data.availability || {};
  const social = data.social || {};
  const education = Array.isArray(data.education) ? data.education : [];
  const payments = Array.isArray(data.payments) ? data.payments : [];
  const ratings = Array.isArray(data.ratings) ? data.ratings : [];
  const badges = Array.isArray(data.badges) ? data.badges : [];

  const initials = (basic.full_name || "User Name")
    .split(" ")
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();

  // Normalize languages display (API may return string or array)
  const languagesArray = Array.isArray(basic.languages_known)
    ? basic.languages_known
    : typeof basic.languages_known === "string"
    ? basic.languages_known.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const languagesDisplay = languagesArray.length > 0 ? languagesArray.join(", ") : "N/A";

  const timezoneDisplay = availability.time_zone || "N/A";

  return (
    <div className="fr-page">
      <div className="fr-card">

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <h2 className="fr-title" style={{ margin: 0 }}>Profile Preview</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {basic.is_published && (
              <span style={{ fontSize: 13, fontWeight: 700, color: "#137a3a", background: "#e3f6ea", borderRadius: 999, padding: "4px 12px" }}>
                <i className="bi bi-check-circle-fill" /> Published
              </span>
            )}
            <button type="button" className="fr-btn fr-btn-primary" onClick={() => editSection(SECTIONS.basic)}>
              <i className="bi bi-pencil-square" /> Edit Profile
            </button>
          </div>
        </div>
        {basic.is_published && (
          <p className="fr-small" style={{ marginTop: 8 }}>Your profile is live. Changes you save while editing show to recruiters straight away.</p>
        )}

        <div className="fr-preview-header">
          <div className="fr-preview-img">
            {basic.profile_picture ? (
              <img src={basic.profile_picture} alt="Profile" />
            ) : (
              <div className="fr-avatar-placeholder-large">{initials}</div>
            )}
          </div>

            <div className="fr-preview-basic">
            <h3>{basic.full_name || "Unnamed Freelancer"}</h3>
            <p>{professional?.categories || "No category added"}</p>
            <p className="fr-small">{basic.location || "Not specified"}</p>
          </div>
        </div>

        {/* BASIC INFO */}
        <div className="fr-section">
          <SectionHead title="Basic Info" to={SECTIONS.basic} onEdit={editSection} />
          <div className="fr-info-row"><span>Phone:</span> {basic.phone_number || "N/A"}</div>
          <div className="fr-info-row"><span>Location:</span> {basic.location || "N/A"}</div>
          <div className="fr-info-row"><span>Languages:</span> {languagesDisplay}</div>
        </div>

        {/* PROFESSIONAL */}
        <div className="fr-section">
          <SectionHead title="Professional Details" to={SECTIONS.professional} onEdit={editSection} />
          <div className="fr-info-row"><span>Expertise:</span> {professional.expertise || "N/A"}</div>
          <div className="fr-info-row"><span>Experience:</span> {professional.experience || "N/A"}</div>
          <div className="fr-info-row"><span>Bio:</span> {professional.bio || "No bio added"}</div>
        </div>

        {/* EDUCATION */}
        <div className="fr-section">
          <SectionHead title="Education" to={SECTIONS.education} onEdit={editSection} />
          {education.length === 0 ? (
            <p className="fr-empty">No education added</p>
          ) : (
            education.map((edu, i) => (
              <div key={i} className="fr-edu-item">
                <strong>{edu.degree}</strong>
                <p>{edu.institution}</p>
                <span>{edu.start_year} - {edu.end_year}</span>
              </div>
            ))
          )}
        </div>

        {/* AVAILABILITY */}
        <div className="fr-section">
          <SectionHead title="Availability" to={SECTIONS.availability} onEdit={editSection} />
          <>
            <div className="fr-info-row"><span>Status:</span> {availability.is_available ? "Available" : "Occupied"}</div>
            <div className="fr-info-row"><span>From:</span> {availability.available_from || "N/A"}</div>
            <div className="fr-info-row"><span>To:</span> {availability.available_to || "N/A"}</div>
            <div className="fr-info-row"><span>Timezone:</span> {timezoneDisplay}</div>
            <div className="fr-info-row"><span>Days:</span> {Array.isArray(availability.available_days) ? availability.available_days.join(", ") : "No days selected"}</div>
          </>
        </div>

        {/* PAYMENT METHODS */}
        <div className="fr-section">
          <SectionHead title="Payment Methods" to={SECTIONS.payment} onEdit={editSection} />
          {payments.length === 0 ? (
            <p className="fr-empty">No payment methods added</p>
          ) : (
            payments.map(p => (
              <div key={p.id} className="fr-info-row">
                <span>{p.payment_type}:</span>
                {p.payment_type === "UPI" ? p.upi_id : `${p.account_number} (${p.bank_name})`}
              </div>
            ))
          )}
        </div>

        {/* SOCIAL */}
        <div className="fr-section">
          <SectionHead title="Social Links" to={SECTIONS.social} onEdit={editSection} />
          <div className="fr-info-row"><span>LinkedIn:</span> {social.linkedin_url || "N/A"}</div>
          <div className="fr-info-row"><span>GitHub:</span> {social.github_url || "N/A"}</div>
          <div className="fr-info-row"><span>Portfolio:</span> {social.portfolio_url || "N/A"}</div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="fr-actions">
          {basic.is_published ? (
            <>
              <button type="button" className="fr-btn fr-btn-primary" onClick={() => editSection(SECTIONS.basic)}>
                <i className="bi bi-pencil-square" /> Edit Profile
              </button>
              <button type="button" className="fr-btn fr-btn-secondary" disabled={busy} onClick={unpublishProfile}>
                Unpublish
              </button>
            </>
          ) : (
            <button type="button" className="fr-btn fr-btn-primary" disabled={busy} onClick={publishProfile}>
              {busy ? "Publishing…" : "Publish Profile"}
            </button>
          )}

          {/* ⭐ DELETE BUTTON */}
          <button type="button" className="fr-btn fr-btn-danger" onClick={deleteProfile}>
            Delete Profile
          </button>
        </div>
        <div className="fr-actions" style={{ marginTop: 12 }}>
          <button type="button" className="fr-btn" onClick={() => navigate(SECTIONS.social)}>Previous: Social Links</button>
        </div>

      </div>
    </div>
  );
}
