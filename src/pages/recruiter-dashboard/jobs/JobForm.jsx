// Job fields shared by Post Job and Edit Job. Every field is required.
import LocationAutocomplete from "../../../components/LocationAutocomplete";
import SkillsSelect from "../../../components/SkillsSelect";
import RequiredField from "../utils/RequiredField";
import { blank, EXPERIENCE_OPTIONS, JOB_CATEGORIES, JOB_TYPES, today } from "../utils/recruiterForm";
import { cleanLine, cleanText, formatByRule, toList, toTitleCase } from "../utils/formatText";

export const EMPTY_JOB = {
  title: "", category: "", location: "", employment_type: "full_time", salary_range: "", experience_range: "",
  full_description: "", responsibilities: "", skills: [], eligible_degrees: "", application_deadline: "",
};

/** API job → form values. */
export const jobToForm = (d) => ({
  title: d.title || "",
  category: d.category || "",
  location: d.location || "",
  employment_type: d.employment_type || "full_time",
  salary_range: d.salary_range || "",
  experience_range: d.experience_range || "",
  full_description: d.full_description || "",
  responsibilities: (d.responsibilities || []).join("\n"),
  skills: Array.isArray(d.skills) ? d.skills : [],
  eligible_degrees: Array.isArray(d.eligible_degrees) ? d.eligible_degrees.join(", ") : d.eligible_degrees || "",
  application_deadline: d.application_deadline || "",
});

/** Form values → API payload. */
export const jobPayload = (f) => ({
  title: toTitleCase(f.title),
  category: f.category,
  location: f.location.trim(),
  employment_type: f.employment_type,
  salary_range: cleanLine(f.salary_range),
  experience_range: f.experience_range,
  full_description: cleanText(f.full_description),
  responsibilities: toList(f.responsibilities),
  skills: f.skills,
  eligible_degrees: toList(f.eligible_degrees, { title: true }),
  application_deadline: f.application_deadline || null,
});

/** Returns { field: message } for anything missing or wrong. */
export function validateJob(f, { isNew = true } = {}) {
  const e = {};
  const need = (k, msg) => { if (blank(f[k])) e[k] = msg; };
  need("title", "Enter the job title.");
  need("category", "Select a job category.");
  need("location", "Enter the job location.");
  need("employment_type", "Select the job type.");
  need("salary_range", "Enter the salary range.");
  need("experience_range", "Select the experience required.");
  need("full_description", "Describe the job.");
  if (!e.full_description && f.full_description.trim().length < 30) e.full_description = "Write at least 30 characters.";
  if (!toList(f.responsibilities).length) e.responsibilities = "Add at least one responsibility.";
  if (!f.skills.length) e.skills = "Select at least one skill.";
  if (!toList(f.eligible_degrees).length) e.eligible_degrees = "Enter the education qualification.";
  if (!f.application_deadline) e.application_deadline = "Pick the application deadline.";
  else if (isNew && f.application_deadline < today()) e.application_deadline = "The deadline can't be in the past.";
  return e;
}

const RULES = { title: "title", salary_range: "line", full_description: "text", responsibilities: "list", eligible_degrees: "titlelist" };

export default function JobForm({ form, setForm, errors, setErrors }) {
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
  // keep an older free-text experience value visible until it's changed
  const expOptions = form.experience_range && !EXPERIENCE_OPTIONS.includes(form.experience_range)
    ? [form.experience_range, ...EXPERIENCE_OPTIONS] : EXPERIENCE_OPTIONS;

  return (
    <div className="rd-grid">
      <RequiredField label="Job Title" name="title" error={errors.title}>
        <input id="rf-title" type="text" className={cls("title")} name="title" value={form.title} onChange={onChange} onBlur={onBlur} placeholder="e.g., Risk Analyst" />
      </RequiredField>

      <RequiredField label="Job Category" name="category" error={errors.category}>
        <select id="rf-category" className={cls("category")} name="category" value={form.category} onChange={onChange}>
          <option value="">Select Category</option>
          {JOB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </RequiredField>

      <RequiredField label="Location" name="location" error={errors.location}>
        <div id="rf-location">
          <LocationAutocomplete value={form.location} onChange={(v) => set("location", v)} invalid={!!errors.location}
            placeholder="Start typing a city (or type Remote)" inputClassName="rd-input" />
        </div>
      </RequiredField>

      <RequiredField label="Job Type" name="employment_type" error={errors.employment_type}>
        <select id="rf-employment_type" className={cls("employment_type")} name="employment_type" value={form.employment_type} onChange={onChange}>
          {JOB_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </RequiredField>

      <RequiredField label="Salary Range" name="salary_range" error={errors.salary_range}>
        <input id="rf-salary_range" type="text" className={cls("salary_range")} name="salary_range" value={form.salary_range} onChange={onChange} onBlur={onBlur} placeholder="₹6–10 LPA" />
      </RequiredField>

      <RequiredField label="Experience Required" name="experience_range" error={errors.experience_range}>
        <select id="rf-experience_range" className={cls("experience_range")} name="experience_range" value={form.experience_range} onChange={onChange}>
          <option value="">Select Experience</option>
          {expOptions.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </RequiredField>

      <RequiredField label="Job Description" name="full_description" error={errors.full_description} full>
        <textarea id="rf-full_description" className={cls("full_description", "rd-textarea")} name="full_description" value={form.full_description} onChange={onChange} onBlur={onBlur} placeholder="Describe the job role and expectations..." />
      </RequiredField>

      <RequiredField label="Job Responsibilities" name="responsibilities" error={errors.responsibilities} full hint="One point per line">
        <textarea id="rf-responsibilities" className={cls("responsibilities", "rd-textarea")} name="responsibilities" value={form.responsibilities} onChange={onChange} onBlur={onBlur} placeholder="Paste or type key responsibilities — one point per line" />
      </RequiredField>

      <RequiredField label="Skills Required" name="skills" error={errors.skills} full>
        <div id="rf-skills">
          <SkillsSelect value={form.skills} onChange={(v) => set("skills", v)} invalid={!!errors.skills} placeholder="Select the skills needed" />
        </div>
      </RequiredField>

      <RequiredField label="Education Qualification" name="eligible_degrees" error={errors.eligible_degrees} full>
        <input id="rf-eligible_degrees" type="text" className={cls("eligible_degrees")} name="eligible_degrees" value={form.eligible_degrees} onChange={onChange} onBlur={onBlur} placeholder="MBA, B.Tech, B.Com or relevant degree" />
      </RequiredField>

      <RequiredField label="Application Deadline" name="application_deadline" error={errors.application_deadline} full>
        <input id="rf-application_deadline" type="date" className={cls("application_deadline")} name="application_deadline" value={form.application_deadline} onChange={onChange} min={today()} />
      </RequiredField>
    </div>
  );
}
