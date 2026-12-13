import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useActivity } from "../activity";
import { api } from "../api";
import Field from "../components/Field";
import PageHeader from "../components/PageHeader";
import SpreadsheetHelp from "../components/SpreadsheetHelp";
import StatusBadge from "../components/StatusBadge";
import type { Country, Job, StoredResume } from "../types";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function leadTitle(job: { company: string; role: string; contact_email: string }) {
  const name = job.company || job.contact_email;
  if (!name) return "Removed row";
  return `${name} · ${job.role || "Cold email"}`;
}

function readyJob(job: Job) {
  return EMAIL.test(job.contact_email.trim());
}

export default function Jobs() {
  const { run, trackRun, track, scanTick } = useActivity();
  const [countries, setCountries] = useState<Country[]>([]);
  const [resumes, setResumes] = useState<StoredResume[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [countryId, setCountryId] = useState("");
  const [sheetHeaders, setSheetHeaders] = useState<string[]>([]);
  const [uploadCount, setUploadCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadGen = useRef(0);
  const countryRef = useRef("");
  const pickedDefault = useRef(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [dryRun, setDryRun] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rememberJobs = (next: Job[], gen: number) => {
    if (gen !== loadGen.current) return;
    setJobs(next);
    const ids = new Set(next.map((job) => job.id));
    setSelected((current) => {
      if (!pickedDefault.current) {
        pickedDefault.current = true;
        return next.filter(readyJob).map((job) => job.id);
      }
      return current.filter((id) => ids.has(id));
    });
  };

  const load = () => {
    const gen = ++loadGen.current;
    Promise.all([api.countries(), api.resumes()])
      .then(([nextCountries, nextResumes]) => {
        if (gen !== loadGen.current) return;
        setCountries(nextCountries);
        setResumes(nextResumes);
        let chosen = countryRef.current;
        if (nextCountries.length === 1) chosen = nextCountries[0].id;
        else if (!nextCountries.some((country) => country.id === chosen)) chosen = "";
        countryRef.current = chosen;
        setCountryId(chosen);
        return (chosen ? api.matchJobs(chosen, false) : api.jobs()).then((next) => rememberJobs(next, gen));
      })
      .catch((err: Error) => {
        if (gen === loadGen.current) setError(err.message);
      });
  };

  const onCountry = (id: string) => {
    countryRef.current = id;
    setCountryId(id);
    if (!id) {
      load();
      return;
    }
    const gen = ++loadGen.current;
    setError(null);
    api
      .matchJobs(id, true)
      .then((next) => rememberJobs(next, gen))
      .catch((err: Error) => {
        if (gen === loadGen.current) setError(err.message);
      });
  };

  useEffect(() => {
    load();
  }, [scanTick]);

  const toggle = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const allSelected = jobs.length > 0 && jobs.every((job) => selected.includes(job.id));
  const toggleAll = () => setSelected(allSelected ? [] : jobs.map((job) => job.id));

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!countryId) {
      setError("Select a country before uploading. Each role is matched to a resume from that country.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    track(`Uploading ${file.name}…`, api.uploadJobs(file, countryId))
      .then((result) => {
        const skipped = result.skipped_count ?? result.skipped.length;
        const skipNote = skipped
          ? ` ${skipped} row${skipped === 1 ? " was" : "s were"} skipped because the email was missing or invalid.`
          : "";
        const ready = result.jobs.filter(readyJob);
        loadGen.current += 1;
        pickedDefault.current = true;
        setSheetHeaders(result.columns);
        setUploadCount((count) => count + 1);
        setJobs(result.jobs);
        setSelected(ready.map((job) => job.id));
        if (result.created === 0) {
          setError(`No jobs were added.${skipNote || " The file had no usable rows."}`);
        } else {
          setNotice(
            `Replaced the list with ${result.created} job${result.created === 1 ? "" : "s"} from this file.${skipNote} Jobs with a valid email are selected. Each one got the resume whose role and skills best match it. You can change any of them.`,
          );
        }
        load();
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const running = run?.status === "running";

  const send = () => {
    const items = jobs
      .filter((job) => selected.includes(job.id))
      .map((job) => ({ job_id: job.id, resume_id: job.resume_id || "", country_id: countryId }));
    if (!items.length) {
      setError("Select at least one job.");
      return;
    }
    if (!dryRun && !window.confirm(`Write and send ${items.length} application${items.length === 1 ? "" : "s"} from your mailbox now?`)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    api
      .startSend(dryRun, items)
      .then((started) => {
        trackRun(started);
        setNotice("Writing and sending in the background. Progress is in the top-right corner.");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const resumesFor = (job: Job) => resumes.filter((resume) => resume.country_id === (job.country_id || countryId));

  const chooseResume = (job: Job, resumeId: string) => {
    if (!resumeId) return;
    api
      .setJobResume(job.id, resumeId)
      .then((updated) => setJobs((current) => current.map((item) => (item.id === updated.id ? updated : item))))
      .catch((err: Error) => setError(err.message));
  };

  const listResults = run ? run.results.filter((result) => jobs.some((job) => job.id === result.job_id)) : [];

  return (
    <div className="page">
      <PageHeader
        title="Jobs"
        description="Upload your list, check the resume picked for each role, then send. Each email is written for its job as it goes out. Dry run is the default and does not use your mailbox."
      />
      {notice && <p className="text-sm text-emerald-700">{notice}</p>}
      {error && <p className="text-sm text-rose-600">{error}</p>}

      <SpreadsheetHelp countries={countries} refreshKey={uploadCount} />

      <section className="card">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Country">
            <select className="field" value={countryId} onChange={(event) => onCountry(event.target.value)}>
              {countries.length !== 1 && <option value="">Select a country</option>}
              {countries.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.label}
                </option>
              ))}
            </select>
          </Field>
          <button type="button" className="btn-primary" disabled={busy || !countryId} onClick={() => fileRef.current?.click()}>
            Upload a spreadsheet
          </button>
          <Link to="/send-one" className="btn-secondary">
            Send one email instead
          </Link>
        </div>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={(event) => {
            upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <p className="text-sm text-slate-500">
          Choose a country first. If you only have one, it is selected for you. Resumes from that country are matched to each role. Rows with a missing or invalid email are skipped.
        </p>
        {sheetHeaders.length > 0 && <p className="text-sm text-slate-700">Columns in this file: {sheetHeaders.join(", ")}</p>}
        {countries.length === 0 && <p className="text-sm text-slate-500">Add a country before you send.</p>}
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h2 className="font-semibold">Your jobs</h2>
            {jobs.length > 0 && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} />
                Select all ({selected.length}/{jobs.length})
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={dryRun} onChange={(event) => setDryRun(event.target.checked)} />
              Dry run
            </label>
            <button type="button" className="btn-primary" disabled={busy || running || selected.length === 0} onClick={send}>
              {running ? "Sending…" : dryRun ? `Run dry send (${selected.length})` : `Send applications (${selected.length})`}
            </button>
          </div>
        </div>
        {jobs.length === 0 && <p className="text-sm text-slate-500">No jobs yet.</p>}
        <div className="flex flex-col gap-2">
          {jobs.map((job) => {
            const result = listResults.find((item) => item.job_id === job.id);
            return (
              <article key={job.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-3">
                <label className="flex min-w-0 flex-1 items-center gap-3">
                  <input type="checkbox" checked={selected.includes(job.id)} onChange={() => toggle(job.id)} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{leadTitle(job)}</span>
                    <span className="truncate text-xs text-slate-500">
                      {job.contact_email}
                      {job.country_label ? ` · ${job.country_label}` : ""}
                    </span>
                    {result?.error && <span className="truncate text-xs text-rose-600">{result.error}</span>}
                  </span>
                </label>
                {result && <StatusBadge status={result.status} />}
                {job.country_id || countryId ? (
                  <select className="field max-w-xs" value={job.resume_id || ""} onChange={(event) => chooseResume(job, event.target.value)}>
                    <option value="">Choose a resume</option>
                    {resumesFor(job).map((resume) => (
                      <option key={resume.id} value={resume.id}>
                        {resume.target_role ? `${resume.target_role} · ` : ""}
                        {resume.filename}
                        {resume.is_default ? " (default)" : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="shrink-0 text-xs text-slate-500">Select a country</span>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    api
                      .deleteJob(job.id)
                      .then(() => {
                        setSelected((current) => current.filter((id) => id !== job.id));
                        load();
                      })
                      .catch((err: Error) => setError(err.message))
                  }
                >
                  Remove
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
