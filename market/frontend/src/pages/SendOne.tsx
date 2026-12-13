import { FormEvent, useEffect, useState } from "react";
import { useActivity } from "../activity";
import { api } from "../api";
import Field from "../components/Field";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import type { Country, Job, Preview, StoredResume } from "../types";

const emptyForm = {
  company: "",
  role: "",
  contact_email: "",
  job_description: "",
  skills: "",
  referral_name: "",
};

export default function SendOne() {
  const { run, trackRun, track } = useActivity();
  const [countries, setCountries] = useState<Country[]>([]);
  const [resumes, setResumes] = useState<StoredResume[]>([]);
  const [countryId, setCountryId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [job, setJob] = useState<Job | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [dryRun, setDryRun] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .countries()
      .then((list) => {
        setCountries(list);
        setCountryId((current) => current || list[0]?.id || "");
      })
      .catch((err: Error) => setError(err.message));
    api.resumes().then(setResumes).catch(() => undefined);
  }, []);

  const set = (key: keyof typeof emptyForm, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const write = (event: FormEvent) => {
    event.preventDefault();
    if (!countryId) {
      setError("Add a country first.");
      return;
    }
    setBusy(true);
    setError(null);
    setPreview(null);
    const work = api
      .createJob({ ...form, country_id: countryId, source: "single" })
      .then((created) => {
        setJob(created);
        return api.preview([created.id], countryId, "own");
      })
      .then((rows) => {
        const row = rows[0];
        if (row?.error) setError(row.error);
        else setPreview(row);
      });
    track("Writing your email…", work)
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const chooseResume = (resumeId: string) => {
    if (!job || !resumeId) return;
    api
      .setJobResume(job.id, resumeId)
      .then((updated) => {
        setJob(updated);
        setPreview((current) => (current ? { ...current, resume_id: updated.resume_id || "", resume_filename: updated.resume_filename } : current));
      })
      .catch((err: Error) => setError(err.message));
  };

  const send = () => {
    if (!job || !preview) return;
    if (!preview.subject.trim() || !preview.body.trim()) {
      setError("The email needs a subject and a body.");
      return;
    }
    if (!dryRun && !window.confirm(`Send this email to ${job.contact_email} now?`)) return;
    setBusy(true);
    setError(null);
    api
      .startSend(dryRun, [
        { job_id: job.id, subject: preview.subject, body: preview.body, resume_id: job.resume_id || "", country_id: countryId },
      ])
      .then(trackRun)
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const startOver = () => {
    setForm(emptyForm);
    setJob(null);
    setPreview(null);
    setError(null);
  };

  const result = job && run ? run.results.find((item) => item.job_id === job.id) : undefined;
  const running = run?.status === "running";
  const countryResumes = resumes.filter((resume) => resume.country_id === countryId);

  return (
    <div className="page">
      <PageHeader
        title="Send one email"
        description="Apply to a single job. Write the email, check it and the resume, then send. Use the Jobs page for a spreadsheet of many jobs."
      />
      {error && <p className="text-sm text-rose-600">{error}</p>}

      <form onSubmit={write} className="card">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Contact email">
            <input className="field" type="email" required value={form.contact_email} onChange={(event) => set("contact_email", event.target.value)} />
          </Field>
          <Field label="Target country">
            <select className="field" value={countryId} onChange={(event) => setCountryId(event.target.value)}>
              {countries.length === 0 && <option value="">Add a country first</option>}
              {countries.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Company">
            <input className="field" value={form.company} onChange={(event) => set("company", event.target.value)} placeholder="Optional" />
          </Field>
          <Field label="Role">
            <input className="field" value={form.role} onChange={(event) => set("role", event.target.value)} placeholder="Leave blank for a cold email" />
          </Field>
          <Field label="Skills">
            <input className="field" value={form.skills} onChange={(event) => set("skills", event.target.value)} placeholder="Optional" />
          </Field>
          <Field label="Referral name">
            <input className="field" value={form.referral_name} onChange={(event) => set("referral_name", event.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <Field label="Job description">
          <textarea className="field" rows={5} value={form.job_description} onChange={(event) => set("job_description", event.target.value)} placeholder="Paste the job post for a better email" />
        </Field>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={busy || running}>
            {preview ? "Write again" : "Write email"}
          </button>
          {(job || preview) && (
            <button type="button" className="btn-secondary" onClick={startOver}>
              Start over
            </button>
          )}
        </div>
      </form>

      {preview && job && (
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Preview</h2>
            {result && <StatusBadge status={result.status} />}
          </div>
          {preview.warning && <p className="text-sm text-amber-700">{preview.warning}</p>}
          {result?.error && <p className="text-sm text-rose-600">{result.error}</p>}
          <p className="text-sm text-slate-500">To: {job.contact_email}</p>
          <Field label="Subject">
            <input className="field" value={preview.subject} onChange={(event) => setPreview({ ...preview, subject: event.target.value })} />
          </Field>
          <Field label="Body">
            <textarea className="field" rows={12} value={preview.body} onChange={(event) => setPreview({ ...preview, body: event.target.value })} />
          </Field>
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Resume attached">
              <select className="field" value={job.resume_id || ""} onChange={(event) => chooseResume(event.target.value)}>
                <option value="">Choose a resume</option>
                {countryResumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.target_role ? `${resume.target_role} · ` : ""}
                    {resume.filename}
                    {resume.is_default ? " (default)" : ""}
                  </option>
                ))}
              </select>
            </Field>
            {job.resume_id && (
              <a className="btn-secondary" href={`/api/resumes/file/${job.resume_id}`} target="_blank" rel="noreferrer">
                Open resume
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={dryRun} onChange={(event) => setDryRun(event.target.checked)} />
              Dry run
            </label>
            <button type="button" className="btn-primary" disabled={busy || running} onClick={send}>
              {running ? "Sending…" : dryRun ? "Run dry send" : "Send email"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
