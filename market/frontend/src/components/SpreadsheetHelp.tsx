import { useEffect, useState } from "react";
import { api, formatDate } from "../api";
import type { Country, UploadRecord } from "../types";

const columns: Array<{ name: string; required: boolean; aliases: string; notes: string }> = [
  { name: "email", required: true, aliases: "HR email, contact email, e-mail", notes: "Where the application is sent" },
  { name: "company name", required: false, aliases: "company, organization", notes: "" },
  { name: "role", required: false, aliases: "job title, title, position", notes: "Leave blank to send a general cold email" },
  { name: "job description", required: false, aliases: "description, JD", notes: "Gives the best tailoring" },
  { name: "skills", required: false, aliases: "required skills", notes: "Comma-separated" },
  { name: "country", required: false, aliases: "location", notes: "Must match one of your countries" },
  { name: "referral name", required: false, aliases: "referral", notes: "Mentioned once in the email" },
];

function aiPrompt(countries: Country[]) {
  const labels = countries.length ? countries.map((country) => country.label).join(", ") : "India, UAE";
  return `I'm applying for jobs and need a spreadsheet for an email tool.

Create a table with EXACTLY these columns, in this order, with these header names:
company name | role | email | job description | skills | country | referral name

Rules:
- One row per job.
- "email" must be a real HR or careers email address that I give you or that appears in the job posts I paste below. NEVER guess, invent, or construct an email address (no firstname@company.com guesses). If a job has no email, leave that row out and list it separately at the end.
- "job description": copy the actual description text from the job post, shortened to the key responsibilities and requirements (max ~150 words).
- "skills": comma-separated list of the required skills from the post.
- "country": one of these exact values: ${labels}
- "referral name": leave blank unless I mention a referral.
- Do not add any other columns. Do not merge cells.

Output the table as CSV inside a code block so I can save it as jobs.csv.

Here are the job posts:
[paste job posts, links text, or your list here]`;
}

export default function SpreadsheetHelp({ countries, refreshKey }: { countries: Country[]; refreshKey: number }) {
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.uploads().then(setUploads).catch(() => undefined);
  }, [refreshKey]);

  const prompt = aiPrompt(countries);

  const copy = () => {
    navigator.clipboard
      .writeText(prompt)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => undefined);
  };

  if (!open) {
    return (
      <button type="button" className="btn-secondary w-fit" onClick={() => setOpen(true)}>
        Spreadsheet format, template and AI prompt
      </button>
    );
  }

  return (
    <section className="card">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold">Spreadsheet format, template and AI prompt</h2>
        <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-slate-600">
          Upload a .xlsx or .csv file under 2 MB with at most 500 rows. Put the column names in the first row. Only the sheet that was open when the file was saved is read.
          Rows without a valid email are skipped.
        </p>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead>
              <tr>
                <th className="th">Column</th>
                <th className="th">Required</th>
                <th className="th">Also accepted</th>
                <th className="th">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {columns.map((column) => (
                <tr key={column.name}>
                  <td className="td font-mono">{column.name}</td>
                  <td className="td">{column.required ? "Yes" : "No"}</td>
                  <td className="td">{column.aliases}</td>
                  <td className="td">{column.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <a className="btn-secondary w-fit" href="/api/jobs/template">
          Download Excel template
        </a>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Tip: let ChatGPT or another AI build the file</h3>
          <p className="text-sm text-slate-600">
            Copy this prompt, paste your job posts at the end, and save the CSV it returns as jobs.csv.
          </p>
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">{prompt}</pre>
          <button type="button" className="btn-secondary w-fit" onClick={copy}>
            {copied ? "Copied" : "Copy prompt"}
          </button>
          <p className="text-sm text-amber-700">
            Check every email address before uploading. AI tools often invent addresses, and bounced emails hurt your mailbox's reputation.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Your recent uploads</h3>
          <p className="text-xs text-slate-500">
            Uploaded files are deleted after 30 days. Your send history (date, company, role and email) is kept.
          </p>
          {uploads.length === 0 && <p className="text-sm text-slate-500">No uploads yet.</p>}
          {uploads.map((upload) => (
            <div key={upload.id} className="flex flex-wrap justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <a className="truncate font-medium text-indigo-600" href={`/api/jobs/uploads/${upload.id}/file`}>
                {upload.filename}
              </a>
              <span className="text-xs text-slate-500">
                {upload.row_count} rows · uploaded {formatDate(upload.created_at)} · deleted {formatDate(upload.expires_at)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
