// Internship fields shared by Post Internship and Edit Internship. Every field is required.
import LocationAutocomplete from "../../../components/LocationAutocomplete";
import SkillsSelect from "../../../components/SkillsSelect";
import RequiredField from "../utils/RequiredField";
import { blank, INTERNSHIP_MODES, JOB_CATEGORIES, today } from "../utils/recruiterForm";
import { cleanLine, cleanText, formatByRule, toList, toTitleCase } from "../utils/formatText";

export const EMPTY_INTERNSHIP = {
  title: "", category: "", location: "", internship_type: "remote", stipend: "", duration: "",
  description: "", responsibilities: "", skills: [], eligibility: "", application_deadline: "",
};

export const internshipToForm = (d) => ({
  title: d.title || "",
  category: d.category || "",
  location: d.location || "",
  internship_type: d.internship_type || "remote",
  stipend: d.stipend || "",
  duration: d.duration || "",
  description: d.full_description || "",
  responsibilities: (d.responsibilities || []).join("\n"),
  skills: Array.isArray(d.skills) ? d.skills : [],
  eligibility: d.eligibility || "",
  application_deadline: d.application_deadline || "",
});

export const internshipPayload = (f, companyName) => ({
  title: toTitleCase(f.title),
  ...(companyName ? { company_name: companyName } : {}),
  category: f.category,
  location: f.location.trim(),
  internship_type: f.internship_type,
  stipend: cleanLine(f.stipend),
  duration: cleanLine(f.duration),
  full_description: cleanText(f.description),
  short_description: cleanText(f.description).slice(0, 120),
  responsibilities: toList(f.responsibilities),
  skills: f.skills,
  eligibility: toList(f.eligibility, { title: true }).join(", "),
  application_deadline: f.application_deadline || null,
});

export function validateInternship(f, { isNew = true } = {}) {
  const e = {};
  const need = (k, msg) => { if (blank(f[k])) e[k] = msg; };
  need("title", "Enter the internship title.");
  need("category", "Select a category.");
  need("location", "Enter the location.");
  need("internship_type", "Select the internship mode.");
  need("stipend", "Enter the stipend (or write Unpaid).");
  need("duration", "Enter the duration, e.g. 3 Months.");
  need("description", "Describe the internship.");
  if (!e.description && f.description.trim().length < 30) e.description = "Write at least 30 characters.";
  if (!toList(f.responsibilities).length) e.responsibilities = "Add at least one responsibility.";
  if (!f.skills.length) e.skills = "Select at least one skill.";
  if (!toList(f.eligibility).length) e.eligibility = "Enter who can apply, e.g. B.Tech, BBA.";
  if (!f.application_deadline) e.application_deadline = "Pick the application deadline.";
  else if (isNew && f.application_deadline < today()) e.application_deadline = "The deadline can't be in the past.";
  return e;
}

const RULES = { title: "title", stipend: "line", duration: "line", description: "text", responsibilities: "list", eligibility: "titlelist" };

export default function InternshipForm({ form, setForm, errors, setErrors }) {
  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => { const n = { ...p }; delete n[k]; return n; });
  };
  const onChange = (e) => set(e.target.name, e.target.value);
  const onBlur = (e) => {
    const rule = RULES[e.target.name];
    if (rule) setForm((p) => ({ ...p, [e.target.name]: formatByRule(rule, e.target.value) }));
  };
  const cls = (k, base = "rd-input") => `${base}${errors[k] ? " fx-invalid" : ""}`;
  // keep an older free-text category visible until it's changed
  const categories = form.category && !JOB_CATEGORIES.includes(form.category) ? [form.category, ...JOB_CATEGORIES] : JOB_CATEGORIES;

  return (
    <div className="rd-grid">
      <RequiredField label="Internship Title" name="title" error={errors.title}>
        <input id="rf-title" name="title" value={form.title} onChange={onChange} onBlur={onBlur} className={cls("title")} placeholder="e.g., Risk Analyst Intern" />
      </RequiredField>

      <RequiredField label="Category" name="category" error={errors.category}>
        <select id="rf-category" name="category" value={form.category} onChange={onChange} className={cls("category")}>
          <option value="">Select Category</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </RequiredField>

      <RequiredField label="Location" name="location" error={errors.location}>
        <div id="rf-location">
          <LocationAutocomplete value={form.location} onChange={(v) => set("location", v)} invalid={!!errors.location}
            placeholder="Start typing a city (or type Remote)" inputClassName="rd-input" />
        </div>
      </RequiredField>

      <RequiredField label="Internship Mode" name="internship_type" error={errors.internship_type}>
        <select id="rf-internship_type" name="internship_type" value={form.internship_type} onChange={onChange} className={cls("internship_type")}>
          {INTERNSHIP_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </RequiredField>

      <RequiredField label="Stipend" name="stipend" error={errors.stipend}>
        <input id="rf-stipend" name="stipend" value={form.stipend} onChange={onChange} onBlur={onBlur} className={cls("stipend")} placeholder="₹5,000 – ₹15,000 or Unpaid" />
      </RequiredField>

      <RequiredField label="Duration" name="duration" error={errors.duration}>
        <input id="rf-duration" name="duration" value={form.duration} onChange={onChange} onBlur={onBlur} className={cls("duration")} placeholder="2 Months, 6 Months..." />
      </RequiredField>

      <RequiredField label="Description" name="description" error={errors.description} full>
        <textarea id="rf-description" name="description" value={form.description} onChange={onChange} onBlur={onBlur} className={cls("description", "rd-textarea")} placeholder="Describe the internship: assisting in risk analysis, preparing reports, monitoring KRIs, validating data, supporting audits..." />
      </RequiredField>

      <RequiredField label="Responsibilities" name="responsibilities" error={errors.responsibilities} full hint="One point per line">
        <textarea id="rf-responsibilities" name="responsibilities" value={form.responsibilities} onChange={onChange} onBlur={onBlur} className={cls("responsibilities", "rd-textarea")} placeholder="Paste or type one point per line — e.g. Assist in research" />
      </RequiredField>

      <RequiredField label="Skills Required" name="skills" error={errors.skills} full>
        <div id="rf-skills">
          <SkillsSelect value={form.skills} onChange={(v) => set("skills", v)} invalid={!!errors.skills} placeholder="Select the skills needed" />
        </div>
      </RequiredField>

      <RequiredField label="Eligibility" name="eligibility" error={errors.eligibility} full>
        <input id="rf-eligibility" name="eligibility" value={form.eligibility} onChange={onChange} onBlur={onBlur} className={cls("eligibility")} placeholder="B.Tech, BBA, etc." />
      </RequiredField>

      <RequiredField label="Application Deadline" name="application_deadline" error={errors.application_deadline} full>
        <input id="rf-application_deadline" type="date" name="application_deadline" value={form.application_deadline} onChange={onChange} className={cls("application_deadline")} min={today()} />
      </RequiredField>
    </div>
  );
}
