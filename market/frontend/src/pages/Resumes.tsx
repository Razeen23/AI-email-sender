import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useActivity } from "../activity";
import { api, profileDraftKey } from "../api";
import PageHeader from "../components/PageHeader";
import type { Country, StoredResume } from "../types";

const MAX_PER_COUNTRY = 5;
const MAX_COUNTRIES = 3;

function ScanState({ resume }: { resume: StoredResume }) {
  if (resume.scan_status === "pending") return <span className="text-xs text-indigo-600">Scanning for role and skills…</span>;
  if (resume.scan_status === "failed") return <span className="text-xs text-amber-700">Could not read this file. Type the role and skills, or scan again.</span>;
  return null;
}

function ResumeDetails({ resume, onSaved, onError }: { resume: StoredResume; onSaved: () => void; onError: (message: string) => void }) {
  const [role, setRole] = useState(resume.target_role);
  const [skills, setSkills] = useState(resume.skills);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRole(resume.target_role);
    setSkills(resume.skills);
  }, [resume.target_role, resume.skills]);

  const changed = role !== resume.target_role || skills !== resume.skills;

  const save = () => {
    setSaving(true);
    api
      .updateResumeDetails(resume.id, role, skills)
      .then(onSaved)
      .catch((err: Error) => onError(err.message))
      .finally(() => setSaving(false));
  };

  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
      <input className="field" placeholder="Role, e.g. Backend Developer" value={role} onChange={(event) => setRole(event.target.value)} />
      <input className="field" placeholder="Skills, comma separated" value={skills} onChange={(event) => setSkills(event.target.value)} />
      <button type="button" className="btn-secondary" disabled={!changed || saving} onClick={save}>
        {saving ? "Saving…" : "Save"}
      </button>
    </div>
  );
}

export default function Resumes() {
  const navigate = useNavigate();
  const { track, refreshScans, scanTick } = useActivity();
  const [countries, setCountries] = useState<Country[]>([]);
  const [resumes, setResumes] = useState<StoredResume[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    api.countries().then(setCountries).catch((err: Error) => setError(err.message));
    api.resumes().then(setResumes).catch((err: Error) => setError(err.message));
  };

  useEffect(() => {
    load();
  }, [scanTick]);

  const upload = (countryId: string, picked: File[], alreadyStored: number) => {
    const room = MAX_PER_COUNTRY - alreadyStored;
    const accepted = picked.slice(0, Math.max(room, 0));
    const skipped = picked.length - accepted.length;
    if (accepted.length === 0) return;
    setBusyId(countryId);
    setError(null);
    setNotice(null);
    const work = (async () => {
      const failures: string[] = [];
      let saved = 0;
      for (const file of accepted) {
        try {
          await api.uploadCountryResume(countryId, file);
          saved += 1;
        } catch (err) {
          failures.push(err instanceof Error ? err.message : `Could not upload ${file.name}.`);
        }
      }
      return { saved, failures };
    })();
    const label = accepted.length === 1 ? `Uploading ${accepted[0].name}…` : `Uploading ${accepted.length} resumes…`;
    track(label, work)
      .then(({ saved, failures }) => {
        if (saved > 0) {
          const savedLine =
            saved === 1
              ? "Resume saved. It is being scanned for its role and skills, which decide which jobs it is sent with."
              : `${saved} resumes saved. They are being scanned for their role and skills, which decide which jobs they are sent with.`;
          const skippedLine =
            skipped > 0
              ? ` ${skipped} ${skipped === 1 ? "file was" : "files were"} left out because this country can keep ${MAX_PER_COUNTRY}.`
              : "";
          setNotice(`${savedLine}${skippedLine}`);
          load();
          refreshScans();
        }
        if (failures.length > 0) setError(failures.join(" "));
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusyId(null));
  };

  const rescan = (resume: StoredResume) => {
    api
      .rescanResume(resume.id)
      .then(() => {
        load();
        refreshScans();
      })
      .catch((err: Error) => setError(err.message));
  };

  const fillProfile = (resume: StoredResume) => {
    setBusyId(resume.id);
    setError(null);
    track("Reading resume…", api.fillFromResume(resume.id))
      .then((draft) => {
        sessionStorage.setItem(profileDraftKey, JSON.stringify(draft));
        navigate("/profile");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusyId(null));
  };

  return (
    <div className="page">
      <PageHeader
        title="Resumes"
        description={`Up to ${MAX_PER_COUNTRY} resumes for each country (up to ${MAX_COUNTRIES} countries). Each upload is scanned for the role it targets and its skills, and jobs get the resume that matches them best. The default is used when nothing matches.`}
      />
      {notice && <p className="text-sm text-emerald-700">{notice}</p>}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {countries.length === 0 && (
        <section className="card">
          <p className="text-sm text-slate-500">
            Add a country first. Resumes are grouped by the countries you save. <Link className="font-medium text-indigo-600" to="/countries">Open countries</Link>
          </p>
        </section>
      )}
      {countries.map((country) => {
        const files = resumes.filter((resume) => resume.country_id === country.id);
        const atLimit = files.length >= MAX_PER_COUNTRY;
        return (
          <section key={country.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="font-semibold">{country.label}</h2>
                <p className="text-sm text-slate-500">
                  {files.length}/{MAX_PER_COUNTRY} resumes{atLimit ? ". Remove one to upload another." : ""}
                </p>
              </div>
              <label className={`btn-secondary ${atLimit || busyId === country.id ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}>
                {busyId === country.id ? "Uploading…" : "Upload PDF or Word"}
                <input
                  className="sr-only"
                  type="file"
                  multiple
                  disabled={atLimit || busyId === country.id}
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(event) => {
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    upload(country.id, picked, files.length);
                  }}
                />
              </label>
            </div>
            <div className="flex flex-col gap-2">
              {files.map((resume) => (
                <article key={resume.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 px-3 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-col">
                      <a className="truncate text-sm font-medium text-indigo-600" href={`/api/resumes/file/${resume.id}`} target="_blank" rel="noreferrer">
                        {resume.filename}
                      </a>
                      {resume.is_default && <span className="text-xs text-emerald-700">Default for {country.label}</span>}
                      <ScanState resume={resume} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!resume.is_default && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() =>
                            api
                              .makeDefaultResume(resume.id)
                              .then(() => {
                                setNotice(`${resume.filename} is now the default for ${country.label}.`);
                                load();
                              })
                              .catch((err: Error) => setError(err.message))
                          }
                        >
                          Make default
                        </button>
                      )}
                      <button type="button" className="btn-secondary" disabled={resume.scan_status === "pending"} onClick={() => rescan(resume)}>
                        Scan again
                      </button>
                      <button type="button" className="btn-secondary" disabled={busyId === resume.id} onClick={() => fillProfile(resume)}>
                        Fill profile
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => api.deleteCountryResume(resume.id).then(load).catch((err: Error) => setError(err.message))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <ResumeDetails
                    resume={resume}
                    onSaved={() => {
                      setNotice(`Saved the role and skills for ${resume.filename}. Jobs were matched again.`);
                      load();
                    }}
                    onError={setError}
                  />
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
