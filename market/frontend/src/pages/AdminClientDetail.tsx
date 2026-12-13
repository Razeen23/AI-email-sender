import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDate } from "../api";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import type { ClientDetail } from "../types";

const styleLabels: Record<string, string> = {
  very_formal: "Very formal",
  formal: "Formal",
  casual: "Casual",
  very_casual: "Very casual",
  genz: "Gen Z",
};

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="min-w-0 break-all text-right font-medium">{children || <span className="text-slate-300">—</span>}</span>
    </div>
  );
}

function ExternalLink({ href }: { href: string }) {
  if (!href) return null;
  const url = href.startsWith("http") ? href : `https://${href}`;
  return (
    <a className="text-indigo-600" href={url} target="_blank" rel="noreferrer">
      {href}
    </a>
  );
}

export default function AdminClientDetail() {
  const { id = "" } = useParams();
  const [detail, setDetail] = useState<ClientDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    api.adminClient(id).then(setDetail).catch((err: Error) => setError(err.message));
  };

  useEffect(load, [id]);

  if (error && !detail) return <p className="text-sm text-rose-600">{error}</p>;
  if (!detail) return <p className="text-sm text-slate-500">Loading client…</p>;

  const { client, profile, style, setup, countries, resumes, mailbox, uploads, sends, audit } = detail;
  const countryLabel = (countryId: string) => countries.find((country) => country.id === countryId)?.label || "";

  const signInAs = () => {
    setBusy(true);
    setError(null);
    api
      .adminImpersonate(client.id)
      .then(() => window.location.assign("/"))
      .catch((err: Error) => {
        setError(err.message);
        setBusy(false);
      });
  };

  const toggleDisabled = () => {
    setBusy(true);
    setError(null);
    api
      .adminSetDisabled(client.id, !client.is_disabled)
      .then(load)
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  return (
    <div className="page">
      <Link to="/admin" className="text-sm font-medium text-indigo-600">
        ← All clients
      </Link>
      <PageHeader
        title={profile.name || client.email}
        description={`${client.email} · joined ${formatDate(client.created_at)}${client.is_disabled ? " · disabled" : ""}`}
        actions={
          <>
            <button type="button" className="btn-primary" disabled={busy || client.is_disabled} onClick={signInAs}>
              Sign in as client
            </button>
            <button type="button" className={client.is_disabled ? "btn-secondary" : "btn-danger"} disabled={busy} onClick={toggleDisabled}>
              {client.is_disabled ? "Enable account" : "Disable account"}
            </button>
          </>
        }
      />
      {error && <p className="text-sm text-rose-600">{error}</p>}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="card gap-0">
          <h2 className="mb-2 font-semibold">Personal information</h2>
          <Row label="Name">{profile.name}</Row>
          <Row label="Headline">{profile.headline}</Row>
          <Row label="Contact email">{profile.email}</Row>
          <Row label="Phone">{profile.phone}</Row>
          <Row label="Location">{[profile.city, profile.country].filter(Boolean).join(", ")}</Row>
          <Row label="LinkedIn"><ExternalLink href={profile.linkedin} /></Row>
          <Row label="GitHub"><ExternalLink href={profile.github} /></Row>
          <Row label="Portfolio"><ExternalLink href={profile.portfolio} /></Row>
          <Row label="Experience entries">{String(profile.experience.length)}</Row>
          <Row label="Projects">{String(profile.projects.length)}</Row>
          <Row label="Skill groups">{String(profile.skills.length)}</Row>
        </article>

        <article className="card gap-0">
          <h2 className="mb-2 font-semibold">Setup and settings · {setup.percent}% complete</h2>
          {setup.steps.map((step) => (
            <Row key={step.key} label={step.label}>
              {step.done ? <span className="text-emerald-700">Done</span> : <span className={step.optional ? "text-slate-400" : "text-amber-700"}>Not yet</span>}
            </Row>
          ))}
          <Row label="Email style">{style.saved ? styleLabels[style.email_style] : ""}</Row>
          <Row label="Achievement method">{style.saved ? style.achievement_method.toUpperCase() : ""}</Row>
          <Row label="Extra instructions">{style.extra_instructions}</Row>
          <Row label="Mailbox">{mailbox.configured ? `${mailbox.from_email} via ${mailbox.host}:${mailbox.port}` : ""}</Row>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="card">
          <h2 className="font-semibold">Resumes ({resumes.length}/5)</h2>
          {resumes.length === 0 && <p className="text-sm text-slate-500">No resumes uploaded.</p>}
          {resumes.map((resume) => (
            <div key={resume.id} className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <span className="truncate font-medium">{resume.filename}</span>
              <span className="shrink-0 text-xs text-slate-500">
                {countryLabel(resume.country_id)}
                {resume.is_default ? " · default" : ""}
              </span>
            </div>
          ))}
          <p className="text-xs text-slate-400">Sign in as the client to open the files.</p>
        </article>

        <article className="card">
          <h2 className="font-semibold">Spreadsheet uploads</h2>
          {uploads.length === 0 && <p className="text-sm text-slate-500">No uploads in the last 30 days.</p>}
          {uploads.map((upload) => (
            <div key={upload.id} className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <span className="truncate font-medium">
                {upload.filename} · {upload.row_count} rows
              </span>
              <span className="shrink-0 text-xs text-slate-500">deleted {formatDate(upload.expires_at)}</span>
            </div>
          ))}
        </article>
      </section>

      <section className="card">
        <h2 className="font-semibold">Send history ({sends.length})</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead>
              <tr>
                <th className="th">When</th>
                <th className="th">Company</th>
                <th className="th">Role</th>
                <th className="th">Sent to</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sends.map((row) => (
                <tr key={row.id}>
                  <td className="td">{formatDate(row.created_at)}</td>
                  <td className="td">{row.company}</td>
                  <td className="td">{row.role || "Cold email"}</td>
                  <td className="td">{row.contact_email}</td>
                  <td className="td">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sends.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">No sends yet.</p>}
        </div>
      </section>

      <section className="card">
        <h2 className="font-semibold">Admin activity on this account</h2>
        {audit.length === 0 && <p className="text-sm text-slate-500">No admin activity.</p>}
        {audit.map((row, index) => (
          <div key={`${row.created_at}-${index}`} className="flex justify-between gap-3 text-sm">
            <span>{row.action}</span>
            <span className="text-xs text-slate-500">
              {row.admin_email} · {formatDate(row.created_at)}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
