import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import Field from "../components/Field";
import PageHeader from "../components/PageHeader";
import type { AchievementMethod, EmailStyle, Style as StyleSettings } from "../types";

const styles: Array<{ value: EmailStyle; label: string; sample: string }> = [
  { value: "very_formal", label: "Very formal", sample: "Dear Hiring Manager, I am writing to express my interest in…" },
  { value: "formal", label: "Formal", sample: "Dear Hiring Team, I would like to apply for…" },
  { value: "casual", label: "Casual", sample: "Hi there, I came across your opening for…" },
  { value: "very_casual", label: "Very casual", sample: "Hey! I saw you're hiring a…" },
  { value: "genz", label: "Gen Z", sample: "Hi! Your frontend role looks like a perfect fit, here's why…" },
];

const methods: Array<{ value: AchievementMethod; label: string; description: string; example: string }> = [
  {
    value: "car",
    label: "CAR: Challenge, Action, Result",
    description: "Best for describing technical achievements.",
    example: "Pages were loading slowly, so I moved the dashboard to lazy-loaded routes and cut load time by 40%.",
  },
  {
    value: "star",
    label: "STAR: Situation, Task, Action, Result",
    description: "Best for explaining project experience.",
    example: "During a product launch, I owned the checkout flow, rebuilt the payment form, and we shipped on schedule.",
  },
  {
    value: "par",
    label: "PAR: Problem, Action, Result",
    description: "Best for short, punchy achievement statements.",
    example: "Fixed recurring API timeouts by adding caching, which removed most support tickets about slowness.",
  },
  {
    value: "xyz",
    label: "XYZ: Accomplished X, measured by Y, by doing Z",
    description: "Google's resume formula. Leads with the outcome.",
    example: "Reduced build time by 50% (from 10 to 5 minutes) by splitting the CI pipeline into parallel jobs.",
  },
];

export default function Style() {
  const [form, setForm] = useState<Omit<StyleSettings, "saved">>({
    email_style: "formal",
    achievement_method: "car",
    extra_instructions: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .style()
      .then(({ saved: _saved, ...rest }) => setForm(rest))
      .catch((err: Error) => setError(err.message));
  }, []);

  const save = (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    api
      .saveStyle(form)
      .then(() => setNotice("Saved. Your next previews use this style."))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const informal = form.email_style === "very_casual" || form.email_style === "genz";

  return (
    <div className="page">
      <PageHeader
        title="Email style"
        description="Choose how your applications sound and how your achievements are written. The AI only uses facts from your profile."
      />
      <form onSubmit={save} className="flex flex-col gap-6">
        <section className="card">
          <h2 className="font-semibold">Tone</h2>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {styles.map((style) => (
              <label
                key={style.value}
                className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-3 py-3 ${
                  form.email_style === style.value ? "border-indigo-500 bg-indigo-50" : "border-slate-200"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name="email_style"
                    checked={form.email_style === style.value}
                    onChange={() => setForm((current) => ({ ...current, email_style: style.value }))}
                  />
                  {style.label}
                </span>
                <span className="text-xs text-slate-500">{style.sample}</span>
              </label>
            ))}
          </div>
          {informal && (
            <p className="text-sm text-amber-700">
              Many recruiters expect a professional tone. Preview a few emails before sending with this style.
            </p>
          )}
        </section>

        <section className="card">
          <h2 className="font-semibold">Achievement method</h2>
          <p className="text-sm text-slate-500">
            Used for the one or two achievement sentences in each email.
          </p>
          <div className="flex flex-col gap-2">
            {methods.map((method) => (
              <label
                key={method.value}
                className={`flex cursor-pointer flex-col gap-1 rounded-xl border px-3 py-3 ${
                  form.achievement_method === method.value ? "border-indigo-500 bg-indigo-50" : "border-slate-200"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name="achievement_method"
                    checked={form.achievement_method === method.value}
                    onChange={() => setForm((current) => ({ ...current, achievement_method: method.value }))}
                  />
                  {method.label}
                </span>
                <span className="text-xs text-slate-500">{method.description}</span>
                <span className="text-xs italic text-slate-400">“{method.example}”</span>
              </label>
            ))}
          </div>
        </section>

        <section className="card">
          <Field label="Anything else the AI should know? (optional, 300 characters)">
            <textarea
              className="field"
              rows={3}
              maxLength={300}
              value={form.extra_instructions}
              onChange={(event) => setForm((current) => ({ ...current, extra_instructions: event.target.value }))}
              placeholder="For example: I can join within 2 weeks. I am open to relocating to Dubai."
            />
          </Field>
          <p className="text-xs text-slate-400">{form.extra_instructions.length}/300</p>
          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="submit" className="btn-primary w-fit" disabled={busy}>
            {busy ? "Saving…" : "Save style"}
          </button>
        </section>
      </form>
    </div>
  );
}
