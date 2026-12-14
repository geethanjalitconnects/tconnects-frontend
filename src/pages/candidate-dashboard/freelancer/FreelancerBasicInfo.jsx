// Freelancer → Basic information. Every field is required.
// Phone (+91, 10 digits) and location are pre-filled from the Profile page; the profile photo is the
// Profile-page photo unless a separate freelancer photo is uploaded (JPG/JPEG, max 2 MB, cropped round).
import React, { useState, useEffect, useContext } from "react";
import api from "../../../config/api";
import toast from "react-hot-toast";
import "./Freelancer.css";
import "../../../components/FormExtras.css";
import { AuthContext } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import useMyDetails from "../../../hooks/useMyDetails";
import LocationAutocomplete from "../../../components/LocationAutocomplete";
import AvatarCropper from "../../../components/AvatarCropper";
import useAutoSaveNav from "./useAutoSaveNav";
import { apiMessage, fieldErrors, languagesToText, PHOTO_MAX_MB, tenDigits, textToLanguages, validMobile } from "./freelancerRules";

export default function FreelancerBasicInfo() {
  const [form, setForm] = useState({ phone: "", location: "", languages: "", is_published: false });
  const [photo, setPhoto] = useState({ url: "", fromProfile: false });
  const [cropFile, setCropFile] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const myDetails = useMyDetails();
  const fullName = (user?.full_name || myDetails?.full_name || "").trim();
  const editable = { phone: form.phone, location: form.location.trim(), languages: textToLanguages(form.languages) };
  // eslint-disable-next-line no-use-before-define
  const nav = useAutoSaveNav(editable, () => handleSave());

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/api/profiles/freelancer/basic/");
        setForm({
          phone: tenDigits(data.phone_number),
          location: data.location || "",
          languages: languagesToText(data.languages_known),
          is_published: !!data.is_published,
        });
        setPhoto({ url: data.profile_picture || "", fromProfile: !!data.photo_from_profile });
        nav.markSaved({ phone: tenDigits(data.phone_number), location: (data.location || "").trim(), languages: data.languages_known || [] });
      } catch {
        toast.error("Unable to load basic information.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Pre-fill phone and location from the Profile page when they're still empty here.
  useEffect(() => {
    if (loading || !myDetails) return;
    setForm((f) => ({
      ...f,
      phone: f.phone || tenDigits(myDetails.phone),
      location: f.location || myDetails.location,
    }));
    if (!photo.url && myDetails.photo) setPhoto({ url: myDetails.photo, fromProfile: true });
  }, [loading, myDetails]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!fullName) e.full_name = "Add your full name on the Profile page first.";
    if (!validMobile(form.phone)) e.phone = "Enter a valid number (10 digits, starting with 6, 7, 8 or 9).";
    if (form.location.trim().length < 2) e.location = "Choose your city.";
    if (!textToLanguages(form.languages).length) e.languages = "Add at least one language.";
    if (!photo.url) e.photo = "Upload a profile picture.";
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
      const { data } = await api.patch("/api/profiles/freelancer/basic/", {
        phone_number: `+91${form.phone}`,
        location: form.location.trim(),
        languages_known: textToLanguages(form.languages),
      });
      setForm((f) => ({ ...f, languages: languagesToText(data.languages_known) }));
      nav.markSaved({ ...editable, languages: data.languages_known });
      toast.success("Your basic information has been updated!");
      ok = true;
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors({ phone: fe.phone_number, location: fe.location, languages: fe.languages_known });
      toast.error(apiMessage(err, "Unable to update. Please try again."));
    }
    setSaving(false);
    return ok;
  };

  const togglePublish = async () => {
    if (nav.dirty() && !(await handleSave())) return; // save unsaved changes first
    const publishing = !form.is_published;
    try {
      if (publishing) {
        // The server checks every section (basic, professional, education, availability, payment, links).
        await api.post("/api/profiles/freelancer/publish/");
      } else {
        await api.patch("/api/profiles/freelancer/basic/", { is_published: false });
      }
      setForm((f) => ({ ...f, is_published: publishing }));
      toast.success(publishing ? "Your freelancer profile is live." : "Your profile is hidden from recruiters.");
    } catch (err) {
      toast.error(apiMessage(err, "Unable to change visibility."), { duration: 8000 });
    }
  };

  const pickPhoto = (ev) => {
    const file = ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    if (!/\.(jpe?g)$/i.test(file.name) || (file.type && file.type !== "image/jpeg")) {
      setErrors((e) => ({ ...e, photo: "Only JPG or JPEG photos are allowed." }));
      return toast.error("Only JPG or JPEG photos are allowed.");
    }
    if (file.size > PHOTO_MAX_MB * 1024 * 1024) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      setErrors((e) => ({ ...e, photo: `This photo is ${mb} MB. It must be ${PHOTO_MAX_MB} MB or smaller.` }));
      return toast.error(`Photo is too large (${mb} MB). Maximum size is ${PHOTO_MAX_MB} MB.`);
    }
    setErrors((e) => ({ ...e, photo: undefined }));
    setCropFile(file);
  };

  const uploadPhoto = async (cropped) => {
    setPhotoBusy(true);
    const fd = new FormData();
    fd.append("profile_picture", cropped);
    try {
      const { data } = await api.post("/api/profiles/freelancer/upload-picture/", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setPhoto({ url: data.profile_picture || URL.createObjectURL(cropped), fromProfile: false });
      setCropFile(null);
      toast.success("Profile picture updated.");
    } catch (err) {
      toast.error(apiMessage(err, "Photo upload failed."));
    }
    setPhotoBusy(false);
  };

  if (loading) return <p>Loading...</p>;
  const Err = ({ k }) => (errors[k] ? <p className="fr-error-text">{errors[k]}</p> : null);

  return (
    <div className="fr-page">
      <form className="fr-card fr-form" onSubmit={handleSave} noValidate>
        <h2 className="fr-title">Basic Information</h2>

        <div className="fr-row">
          <label className="fr-label">Email</label>
          <input value={user?.email || ""} className="fr-input" readOnly />
        </div>

        <div className="fr-row">
          <label className="fr-label">Full name *</label>
          <input value={fullName} className={`fr-input${errors.full_name ? " fr-input-error" : ""}`} readOnly placeholder="Add your name on the Profile page" />
          {errors.full_name
            ? <p className="fr-error-text">{errors.full_name} <a href="/candidate-dashboard/profile">Open Profile</a></p>
            : <p className="fx-hint" style={{ marginTop: 4 }}>Comes from your Profile page.</p>}
        </div>

        <div className="fr-row fr-two-col">
          <div>
            <label className="fr-label" htmlFor="fr-phone">Phone number *</label>
            <div className={`fx-phone${errors.phone ? " invalid" : ""}`}>
              <span className="fx-phone-cc">🇮🇳 +91</span>
              <input id="fr-phone" type="tel" inputMode="numeric" maxLength={10} value={form.phone} placeholder="10-digit mobile number"
                onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} />
            </div>
            <Err k="phone" />
          </div>
          <div>
            <label className="fr-label">Location *</label>
            <LocationAutocomplete value={form.location} onChange={(v) => set("location", v)} invalid={!!errors.location} inputClassName="fr-input" />
            <Err k="location" />
          </div>
        </div>

        <div className="fr-row">
          <label className="fr-label" htmlFor="fr-langs">Languages known *</label>
          <input id="fr-langs" value={form.languages} onChange={(e) => set("languages", e.target.value)}
            className={`fr-input${errors.languages ? " fr-input-error" : ""}`} placeholder="English, Hindi, Tamil" maxLength={200} />
          {errors.languages ? <Err k="languages" /> : <p className="fx-hint" style={{ marginTop: 4 }}>Separate languages with commas.</p>}
        </div>

        <div className="fr-row">
          <label className="fr-label">Profile picture *</label>
          <div className="fx-avatar-row" style={{ borderBottom: 0, paddingBottom: 0, marginBottom: 0 }}>
            <div className="fx-avatar">
              {photo.url ? <img src={photo.url} alt="Profile" /> : <span aria-hidden="true">{(fullName || "?").charAt(0).toUpperCase()}</span>}
              <label className="fx-avatar-cam" title="Change photo" aria-label="Change photo">
                <i className="bi bi-camera-fill" />
                <input type="file" accept=".jpg,.jpeg,image/jpeg" onChange={pickPhoto} hidden />
              </label>
            </div>
            <div className="fx-avatar-text">
              <p style={{ marginTop: 0 }}>
                {photo.fromProfile ? "Using the photo from your Profile page. " : ""}
                JPG or JPEG, up to {PHOTO_MAX_MB} MB. You can crop it to a circle.
              </p>
              <label className="fx-btn ghost" style={{ cursor: "pointer" }}>
                <i className="bi bi-upload" /> {photo.url ? (photo.fromProfile ? "Use a different photo" : "Change photo") : "Upload photo"}
                <input type="file" accept=".jpg,.jpeg,image/jpeg" onChange={pickPhoto} hidden />
              </label>
              <Err k="photo" />
            </div>
          </div>
          {cropFile && <AvatarCropper file={cropFile} busy={photoBusy} onCancel={() => setCropFile(null)} onDone={uploadPhoto} />}
        </div>

        <div className="fr-row">
          <label className="fr-label">Profile Visibility</label>
          <button type="button" onClick={togglePublish} className={`fr-btn ${form.is_published ? "fr-btn-danger" : "fr-btn-secondary"}`}>
            {form.is_published ? "Unpublish Profile" : "Publish Profile"}
          </button>
          <p className="fx-hint" style={{ marginTop: 6 }}>You can publish once every section (basic, professional, education, availability, payment and links) is complete.</p>
        </div>

        <div className="fr-actions">
          <button type="submit" className="fr-btn fr-btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </div>

        <div className="fr-actions" style={{ marginTop: 12 }}>
          <button type="button" className="fr-btn" onClick={() => nav.go("/candidate-dashboard/overview", { back: true })}>Back</button>
          <button type="button" className="fr-btn fr-btn-primary" disabled={nav.busy} onClick={() => nav.go("/candidate-dashboard/freelancer/professional-details")}>{nav.busy ? "Saving…" : "Next: Professional Details"}</button>
        </div>
      </form>
    </div>
  );
}
