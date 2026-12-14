// src/pages/candidate-dashboard/Profile.jsx
// Candidate profile. Rules checked before saving (the backend checks the same ones):
//  - Full name, phone, location, experience, skills, about and resume are all required
//  - Phone: +91 and exactly 10 digits (Indian mobile numbers start with 6-9)
//  - Location: Google Places city search (plain text if Google isn't set up)
//  - Skills: risk-management skills dropdown (custom skills allowed)
//  - About you: up to 100 words
//  - Resume: any document or image format, up to 2 MB
//  - Profile photo (optional): JPG/JPEG only, up to 2 MB, cropped to a circle before upload
// "Save changes" with nothing edited shows "No changes made" instead of saving.
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import api from "../../config/api";
import "./CandidateDashboard.css";
import "../../components/FormExtras.css";
import { confirmDialog } from "../../components/ConfirmDialog";
import LocationAutocomplete from "../../components/LocationAutocomplete";
import SkillsSelect from "../../components/SkillsSelect";
import AvatarCropper from "../../components/AvatarCropper";
import { refreshMyDetails } from "../../hooks/useMyDetails";

const MAX_WORDS = 100;
const MAX_RESUME_MB = 2;
const MAX_PHOTO_MB = 2;
const BLOCKED_EXT = /\.(exe|bat|cmd|com|msi|sh|js|jar|vbs|ps1|scr|apk|dll|html?|svg)$/i; // never accepted, for safety

const wordCount = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const tenDigits = (v) => String(v || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(-10);
const fileName = (url) => decodeURIComponent((url || "").split("?")[0].split("/").pop() || "");

const EMPTY = { full_name: "", email: "", phone: "", location: "", experience: "", skills: [], bio: "", resume_url: "", photo_url: "" };
// Only the fields the user edits count as "changes".
const snapshot = (d) => JSON.stringify({
  full_name: d.full_name.trim(), phone: d.phone, location: d.location.trim(), experience: d.experience,
  skills: d.skills, bio: d.bio.trim(),
});

function validate(d) {
  const e = {};
  if (d.full_name.trim().length < 2) e.full_name = "Enter your full name.";
  if (!/^[6-9]\d{9}$/.test(d.phone)) e.phone = "Enter a valid number (10 digits, starting with 6, 7, 8 or 9).";
  if (d.location.trim().length < 2) e.location = "Choose your city.";
  if (!d.experience) e.experience = "Select your experience level.";
  if (!d.skills.length) e.skills = "Pick at least one skill.";
  const words = wordCount(d.bio);
  if (!words) e.bio = "Tell companies a little about yourself.";
  else if (words > MAX_WORDS) e.bio = `Keep this to ${MAX_WORDS} words (now ${words}).`;
  if (!d.resume_url) e.resume = "Upload your resume.";
  return e;
}

const Profile = () => {
  const [userData, setUserData] = useState(EMPTY);
  const [saved, setSaved] = useState(""); // snapshot of what's stored on the server
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef(null);
  const photoInput = useRef(null);
  const [cropFile, setCropFile] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const fromServer = (data) => ({
    full_name: data.user?.full_name || data.full_name || "",
    email: data.user?.email || data.email || "",
    phone: tenDigits(data.phone_number),
    location: data.location || "",
    experience: data.experience_level || "",
    skills: Array.isArray(data.skills) ? data.skills.filter(Boolean) : [],
    bio: data.bio || "",
    resume_url: data.resume || "",
    photo_url: data.profile_picture || "",
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/api/profiles/candidate/me/");
        const d = fromServer(res.data);
        setUserData(d);
        setSaved(snapshot(d));
      } catch (err) {
        console.error("Failed to load profile", err);
        toast.error("Couldn't load your profile. Refresh to try again.");
      }
      setLoading(false);
    })();
  }, []);

  const changed = useMemo(() => saved !== "" && snapshot(userData) !== saved, [userData, saved]);
  const words = wordCount(userData.bio);

  const set = (key, value) => {
    setUserData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // SAVE PROFILE
  const handleSave = async () => {
    if (!changed) {
      toast("No changes made.", { icon: "ℹ️" });
      return;
    }
    const e = validate(userData);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(Object.values(e)[0]);
      return;
    }

    setSaving(true);
    try {
      const res = await api.patch("/api/profiles/candidate/me/", {
        full_name: userData.full_name.trim(),
        phone_number: `+91${userData.phone}`,
        location: userData.location.trim(),
        experience_level: userData.experience,
        skills: userData.skills,
        bio: userData.bio.trim(),
      });
      const d = { ...fromServer(res.data || {}), resume_url: userData.resume_url, photo_url: userData.photo_url, email: userData.email };
      const next = res.data ? d : userData;
      setUserData(next);
      setSaved(snapshot(next));
      refreshMyDetails();
      toast.success("Profile updated.");
    } catch (err) {
      const data = err.response?.data || {};
      const serverErrors = {};
      const map = { full_name: "full_name", phone_number: "phone", location: "location", experience_level: "experience", skills: "skills", bio: "bio" };
      Object.entries(map).forEach(([k, f]) => { if (data[k]) serverErrors[f] = [].concat(data[k])[0]; });
      setErrors(serverErrors);
      toast.error(Object.values(serverErrors)[0] || "Update failed. Try again.");
    }
    setSaving(false);
  };

  // PROFILE PHOTO: pick (JPG/JPEG, max 2 MB) → crop to a circle → upload (saved straight away)
  const handlePhotoPick = (ev) => {
    const file = ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    const isJpeg = /\.(jpe?g)$/i.test(file.name) && (!file.type || file.type === "image/jpeg");
    if (!isJpeg) {
      setErrors((prev) => ({ ...prev, photo: "Only JPG or JPEG photos are allowed." }));
      toast.error("Only JPG or JPEG photos are allowed.");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      setErrors((prev) => ({ ...prev, photo: `This photo is ${mb} MB. It must be ${MAX_PHOTO_MB} MB or smaller.` }));
      toast.error(`Photo is too large (${mb} MB). Maximum size is ${MAX_PHOTO_MB} MB.`);
      return;
    }
    setErrors((prev) => ({ ...prev, photo: undefined }));
    setCropFile(file);
  };

  const uploadPhoto = async (cropped) => {
    setPhotoBusy(true);
    const fd = new FormData();
    fd.append("profile_picture", cropped);
    try {
      const res = await api.post("/api/profiles/candidate/upload-profile-picture/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setUserData((prev) => ({ ...prev, photo_url: res.data.profile_picture }));
      setCropFile(null);
      refreshMyDetails();
      toast.success("Profile photo updated.");
    } catch (err) {
      const msg = err.response?.data?.error || [].concat(err.response?.data?.profile_picture || [])[0] || "Photo upload failed.";
      toast.error(msg);
    }
    setPhotoBusy(false);
  };

  // UPLOAD RESUME (saved straight away)
  const handleResumeUpload = async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = ""; // allow choosing the same file again
    if (!file) return;
    if (BLOCKED_EXT.test(file.name)) {
      toast.error("This file type isn't allowed. Upload a document or an image of your resume.");
      return;
    }
    if (file.size > MAX_RESUME_MB * 1024 * 1024) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      setErrors((prev) => ({ ...prev, resume: `This file is ${mb} MB. The resume must be ${MAX_RESUME_MB} MB or smaller.` }));
      toast.error(`Resume is too large (${mb} MB). Maximum size is ${MAX_RESUME_MB} MB.`);
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("resume", file);
    try {
      const res = await api.post("/api/profiles/candidate/upload-resume/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setUserData((prev) => ({ ...prev, resume_url: res.data.resume_url }));
      setErrors((prev) => ({ ...prev, resume: undefined }));
      toast.success("Resume uploaded.");
    } catch (err) {
      const msg = err.response?.data?.error || [].concat(err.response?.data?.resume || [])[0] || "Resume upload failed.";
      setErrors((prev) => ({ ...prev, resume: msg }));
      toast.error(msg);
    }
    setUploading(false);
  };

  // DELETE RESUME
  const handleResumeDelete = async () => {
    if (!(await confirmDialog({ title: "Delete your resume?", message: "You'll need to upload a resume again before applying to jobs.", confirmText: "Delete resume", danger: true }))) return;
    try {
      await api.delete("/api/profiles/candidate/delete-resume/");
      setUserData((prev) => ({ ...prev, resume_url: "" }));
      toast.success("Resume deleted.");
    } catch (err) {
      console.error("Resume delete error", err);
      toast.error("Failed to delete resume.");
    }
  };

  if (loading) return <p>Loading...</p>;

  const Err = ({ k }) => (errors[k] ? <div className="fx-error"><i className="bi bi-exclamation-circle" /> {errors[k]}</div> : null);

  return (
    <div className="cd-profile">
      <div className="cd-section-header">
        <h2 className="cd-profile-title">Profile Information</h2>
        <p className="cd-profile-subtitle">Keep your details updated so companies can reach you easily.</p>
      </div>

      <div className="cd-profile-card">
        <div className="fx-avatar-row">
          <div className="fx-avatar">
            {userData.photo_url
              ? <img src={userData.photo_url} alt="Your profile" />
              : <span aria-hidden="true">{(userData.full_name || userData.email || "?").trim().charAt(0).toUpperCase()}</span>}
            <button type="button" onClick={() => photoInput.current?.click()} aria-label="Change profile photo" title="Change photo">
              <i className="bi bi-camera-fill" />
            </button>
          </div>
          <div className="fx-avatar-text">
            <h3>{userData.full_name || "Your name"}</h3>
            <p>Profile photo · JPG or JPEG, up to {MAX_PHOTO_MB} MB. You can crop it to a circle.</p>
            <button type="button" className="fx-btn ghost" onClick={() => photoInput.current?.click()}>
              <i className="bi bi-upload" /> {userData.photo_url ? "Change photo" : "Upload photo"}
            </button>
            <Err k="photo" />
          </div>
          <input ref={photoInput} type="file" accept=".jpg,.jpeg,image/jpeg" onChange={handlePhotoPick} style={{ display: "none" }} />
        </div>
        {cropFile && <AvatarCropper file={cropFile} busy={photoBusy} onCancel={() => setCropFile(null)} onDone={uploadPhoto} />}

        <div className="cd-form-grid">
          <div className="cd-form-group">
            <label className="cd-form-label" htmlFor="pf-name">Full Name <span className="cd-required">*</span></label>
            <input id="pf-name" type="text" className={`cd-input${errors.full_name ? " fx-invalid" : ""}`} value={userData.full_name}
              onChange={(e) => set("full_name", e.target.value)} maxLength={200} placeholder="Your full name" />
            <Err k="full_name" />
          </div>

          <div className="cd-form-group">
            <label className="cd-form-label">Email Address</label>
            <input type="text" className="cd-input" value={userData.email} disabled />
          </div>

          <div className="cd-form-group">
            <label className="cd-form-label" htmlFor="pf-phone">Phone Number <span className="cd-required">*</span></label>
            <div className={`fx-phone${errors.phone ? " invalid" : ""}`}>
              <span className="fx-phone-cc">🇮🇳 +91</span>
              <input id="pf-phone" type="tel" inputMode="numeric" value={userData.phone} placeholder="10-digit mobile number"
                maxLength={10}
                onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                onBlur={() => userData.phone && !/^[6-9]\d{9}$/.test(userData.phone) &&
                  setErrors((p) => ({ ...p, phone: "Enter a valid number (10 digits, starting with 6, 7, 8 or 9)." }))} />
            </div>
            <Err k="phone" />
          </div>

          <div className="cd-form-group">
            <label className="cd-form-label">Location <span className="cd-required">*</span></label>
            <LocationAutocomplete value={userData.location} onChange={(v) => set("location", v)} invalid={!!errors.location} />
            <Err k="location" />
          </div>

          <div className="cd-form-group">
            <label className="cd-form-label" htmlFor="pf-exp">Experience Level <span className="cd-required">*</span></label>
            <select id="pf-exp" className={`cd-input${errors.experience ? " fx-invalid" : ""}`} value={userData.experience}
              onChange={(e) => set("experience", e.target.value)}>
              <option value="">Select Experience</option>
              <option value="fresher">Fresher</option>
              <option value="1_year">1 year</option>
              <option value="2_years">2 years</option>
              <option value="3_years">3 years</option>
              <option value="4_plus">4+ years</option>
            </select>
            <Err k="experience" />
          </div>

          <div className="cd-form-group">
            <label className="cd-form-label">Skills <span className="cd-required">*</span></label>
            <SkillsSelect value={userData.skills} onChange={(v) => set("skills", v)} invalid={!!errors.skills} />
            <Err k="skills" />
          </div>

          <div className="cd-form-group cd-full-width">
            <label className="cd-form-label" htmlFor="pf-bio">About You <span className="cd-required">*</span></label>
            <textarea id="pf-bio" className={`cd-textarea${errors.bio || words > MAX_WORDS ? " fx-invalid" : ""}`} value={userData.bio}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="Your background, the risk areas you work in and what kind of role you're looking for." />
            <div className="fx-hint">
              <span>Up to {MAX_WORDS} words.</span>
              <span className={words > MAX_WORDS ? "over" : ""}>{words} / {MAX_WORDS} words</span>
            </div>
            <Err k="bio" />
          </div>

          <div className="cd-form-group cd-full-width cd-upload-card">
            <label className="cd-form-label">Resume <span className="cd-required">*</span></label>

            {userData.resume_url ? (
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "10px", flexWrap: "wrap" }}>
                <a className="cd-resume-name" style={{ margin: 0 }} href={userData.resume_url} target="_blank" rel="noreferrer">
                  {fileName(userData.resume_url)}
                </a>
                <button type="button" onClick={handleResumeDelete}
                  style={{ background: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
                  🗑 Delete
                </button>
              </div>
            ) : (
              <p className="cd-missing-resume">No resume uploaded</p>
            )}

            <div className={`cd-upload-box${errors.resume ? " fx-invalid" : ""}`} role="button" tabIndex={0}
              onClick={() => !uploading && fileInput.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInput.current?.click()}>
              <div className="cd-upload-icon">📄</div>
              <p className="cd-upload-text">
                {uploading ? "Uploading…" : userData.resume_url ? "Upload New Resume" : "Click to upload resume"}
              </p>
              <p className="fx-hint" style={{ justifyContent: "center", margin: 0 }}>
                PDF, Word, image or any document format · max {MAX_RESUME_MB} MB
              </p>
              <input ref={fileInput} type="file" onChange={handleResumeUpload} style={{ display: "none" }} />
            </div>
            <Err k="resume" />
          </div>
        </div>

        <button className="cd-save-btn" onClick={handleSave} disabled={saving || uploading}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
};

export default Profile;
