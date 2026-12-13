import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";
import Field from "../components/Field";
import PageHeader from "../components/PageHeader";
import type { AiProvider, AiSettings } from "../types";

const services: Array<{ id: Exclude<AiProvider, "ollama">; label: string }> = [
  { id: "openai", label: "ChatGPT" },
  { id: "anthropic", label: "Claude" },
  { id: "gemini", label: "Gemini" },
  { id: "grok", label: "Grok" },
  { id: "custom", label: "Other (OpenAI-compatible address)" },
];

const empty: AiSettings & { api_key: string } = {
  provider: "ollama",
  model: "",
  base_url: "",
  key_set: false,
  reachable: false,
  api_key: "",
};

export default function Ai() {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const loadModels = (provider: AiProvider, apiKey: string, baseUrl: string) => {
    api
      .aiModels({ provider, api_key: apiKey, base_url: baseUrl })
      .then((result) => setModels(result.models))
      .catch((err: Error) => setError(err.message));
  };

  useEffect(() => {
    api
      .ai()
      .then((saved) => {
        setForm({ ...saved, base_url: saved.base_url || "", api_key: "" });
        if (saved.provider === "ollama" || saved.key_set) loadModels(saved.provider, "", saved.base_url || "");
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const local = form.provider === "ollama";

  const payload = () => ({
    provider: form.provider,
    model: form.model.trim(),
    api_key: form.api_key,
    base_url: form.base_url.trim(),
  });

  const apply = (saved: AiSettings, message: string) => {
    setForm({ ...saved, api_key: "" });
    setNotice(message);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    api
      .saveAi(payload())
      .then((saved) => apply(saved, local ? "Local model saved." : "API saved. The key stays on the server."))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const test = () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    api
      .testAi(payload())
      .then((saved) => apply(saved, local ? `${saved.model} is available in Ollama.` : `${saved.model} replied. This model can write emails.`))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const chooseLocal = () => setForm((current) => ({ ...current, provider: "ollama" }));
  const chooseApi = () =>
    setForm((current) => ({ ...current, provider: current.provider === "ollama" ? "openai" : current.provider }));

  return (
    <div className="page">
      <PageHeader
        title="AI model"
        description="Emails and resume scans use this model. Pick a local Ollama model, or ChatGPT, Claude, Gemini, Grok, or another OpenAI-compatible address. A Cursor API key runs Cursor agents and cannot write these emails. The key is encrypted and never shown again."
      />
      <form onSubmit={save} className="card w-full max-w-xl">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm text-slate-600">Where the model runs</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="mode" checked={local} onChange={chooseLocal} />
            Local model
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="mode" checked={!local} onChange={chooseApi} />
            API
          </label>
        </fieldset>
        {!local && (
          <Field label="Service">
            <select
              className="field"
              value={form.provider}
              onChange={(event) => {
                const provider = event.target.value as AiProvider;
                setModels([]);
                setForm((current) => ({ ...current, provider, model: "" }));
              }}
            >
              {services.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
        )}
        {form.provider === "custom" && (
          <Field label="API address">
            <input
              className="field"
              value={form.base_url}
              placeholder="https://example.com/v1"
              onChange={(event) => setForm((current) => ({ ...current, base_url: event.target.value }))}
              required
            />
          </Field>
        )}
        <Field label="Model">
          <select className="field" value={form.model} onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))} required>
            <option value="">Choose a model</option>
            {form.model && !models.includes(form.model) && <option value={form.model}>{form.model}</option>}
            {models.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <button
          type="button"
          className="btn-secondary w-fit"
          disabled={busy}
          onClick={() => {
            setError(null);
            loadModels(form.provider, form.api_key, form.base_url);
          }}
        >
          Load models
        </button>
        {local && <p className="text-sm text-slate-500">These are the models installed in Ollama on this machine.</p>}
        {!local && (
          <Field label={form.key_set ? "API key (leave blank to keep the saved one)" : "API key"}>
            <input
              className="field"
              type="password"
              autoComplete="off"
              value={form.api_key}
              onChange={(event) => setForm((current) => ({ ...current, api_key: event.target.value }))}
            />
          </Field>
        )}
        {form.key_set && !local && <p className="text-sm text-emerald-700">An API key is saved for this account.</p>}
        {form.reachable && <p className="text-sm text-emerald-700">{local ? "Ollama has this model." : "This model is available on the key. Test connection checks that it can write."}</p>}
        {notice && <p className="text-sm text-emerald-700">{notice}</p>}
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={busy}>
            Save
          </button>
          <button type="button" className="btn-secondary" onClick={test} disabled={busy}>
            Test connection
          </button>
        </div>
      </form>
    </div>
  );
}
