import type {
  AiProvider,
  AiSettings,
  ClientDetail,
  ClientSummary,
  Country,
  Health,
  Job,
  Mailbox,
  Preview,
  Profile,
  ProfileDraft,
  ResumeMode,
  Run,
  SendRow,
  Setup,
  Stats,
  StoredResume,
  Style,
  UploadRecord,
  User,
} from "./types";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function messageFrom(data: unknown, fallback: string) {
  if (!data || typeof data !== "object" || !("detail" in data)) return fallback;
  const detail = (data as { detail: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => (typeof item === "object" && item && "msg" in item ? String((item as { msg: unknown }).msg) : String(item)))
      .join(" ");
  }
  return fallback;
}

async function request<T>(path: string, init: RequestInit = {}, redirectOn401 = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(path, { ...init, headers, credentials: "include" });
  if (response.status === 401 && redirectOn401 && !["/login", "/register"].includes(window.location.pathname)) {
    window.location.assign("/login");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(response.status, messageFrom(data, response.statusText));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const profileDraftKey = "apply-desk-profile-draft";

export function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export const api = {
  me: () => request<User>("/api/auth/me", {}, false),
  register: (email: string, password: string) =>
    request<User>("/api/auth/register", { method: "POST", body: JSON.stringify({ email, password }) }, false),
  login: (email: string, password: string) =>
    request<User>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, false),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }, false),
  stopImpersonating: () => request<User>("/api/auth/stop-impersonating", { method: "POST" }),
  setup: () => request<Setup>("/api/setup"),
  style: () => request<Style>("/api/profile/style"),
  saveStyle: (payload: Omit<Style, "saved">) =>
    request<Style>("/api/profile/style", { method: "PUT", body: JSON.stringify(payload) }),
  uploads: () => request<UploadRecord[]>("/api/jobs/uploads"),
  sendTestEmail: () => request<{ ok: boolean; sent_to: string }>("/api/mailbox/test-email", { method: "POST" }),
  adminClients: () => request<ClientSummary[]>("/api/admin/clients"),
  adminClient: (id: string) => request<ClientDetail>(`/api/admin/clients/${id}`),
  adminSetDisabled: (id: string, disabled: boolean) =>
    request<ClientSummary>(`/api/admin/clients/${id}/disabled`, { method: "POST", body: JSON.stringify({ disabled }) }),
  adminImpersonate: (id: string) => request<User>(`/api/admin/clients/${id}/impersonate`, { method: "POST" }),
  health: () => request<Health>("/api/health", {}, false),
  stats: () => request<Stats>("/api/stats"),
  history: () => request<SendRow[]>("/api/sends"),
  profile: () => request<Profile>("/api/profile"),
  saveProfile: (profile: Profile) => request<Profile>("/api/profile", { method: "PUT", body: JSON.stringify(profile) }),
  uploadResume: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<Profile>("/api/profile/resume", { method: "POST", body });
  },
  deleteResume: () => request<Profile>("/api/profile/resume", { method: "DELETE" }),
  importProfile: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<ProfileDraft>("/api/profile/import", { method: "POST", body });
  },
  resumes: () => request<StoredResume[]>("/api/resumes"),
  uploadCountryResume: (countryId: string, file: File) => {
    const body = new FormData();
    body.append("country_id", countryId);
    body.append("file", file);
    return request<StoredResume>("/api/resumes", { method: "POST", body });
  },
  updateResumeDetails: (id: string, targetRole: string, skills: string) =>
    request<StoredResume>(`/api/resumes/${id}/details`, {
      method: "PUT",
      body: JSON.stringify({ target_role: targetRole, skills }),
    }),
  rescanResume: (id: string) => request<StoredResume>(`/api/resumes/${id}/scan`, { method: "POST" }),
  makeDefaultResume: (id: string) => request<StoredResume>(`/api/resumes/${id}/default`, { method: "POST" }),
  deleteCountryResume: (id: string) => request<{ ok: boolean }>(`/api/resumes/${id}`, { method: "DELETE" }),
  fillFromResume: (id: string) => request<ProfileDraft>(`/api/resumes/${id}/fill`, { method: "POST" }),
  countries: () => request<Country[]>("/api/countries"),
  createCountry: (payload: Omit<Country, "id">) =>
    request<Country>("/api/countries", { method: "POST", body: JSON.stringify(payload) }),
  updateCountry: (id: string, payload: Omit<Country, "id">) =>
    request<Country>(`/api/countries/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCountry: (id: string) => request<{ ok: boolean }>(`/api/countries/${id}`, { method: "DELETE" }),
  ai: () => request<AiSettings>("/api/ai"),
  aiModels: (payload: { provider: AiProvider; api_key: string; base_url: string }) =>
    request<{ models: string[] }>("/api/ai/models", { method: "POST", body: JSON.stringify(payload) }),
  saveAi: (payload: { provider: AiProvider; model: string; api_key: string; base_url: string }) =>
    request<AiSettings>("/api/ai", { method: "PUT", body: JSON.stringify(payload) }),
  testAi: (payload: { provider: AiProvider; model: string; api_key: string; base_url: string }) =>
    request<AiSettings>("/api/ai/test", { method: "POST", body: JSON.stringify(payload) }),
  mailbox: () => request<Mailbox>("/api/mailbox"),
  saveMailbox: (payload: Mailbox & { password: string }) =>
    request<Mailbox>("/api/mailbox", { method: "PUT", body: JSON.stringify(payload) }),
  testMailbox: (payload: Mailbox & { password: string }) =>
    request<Mailbox>("/api/mailbox/test", { method: "POST", body: JSON.stringify(payload) }),
  jobs: () => request<Job[]>("/api/jobs"),
  matchJobs: (countryId: string, reassign: boolean) =>
    request<Job[]>("/api/jobs/match", { method: "POST", body: JSON.stringify({ country_id: countryId, reassign }) }),
  createJob: (payload: {
    company: string;
    role: string;
    contact_email: string;
    job_description: string;
    skills: string;
    country_id: string | null;
    referral_name: string;
    source?: "list" | "single";
  }) => request<Job>("/api/jobs", { method: "POST", body: JSON.stringify(payload) }),
  setJobResume: (id: string, resumeId: string) =>
    request<Job>(`/api/jobs/${id}/resume`, { method: "PUT", body: JSON.stringify({ resume_id: resumeId }) }),
  deleteJob: (id: string) => request<{ ok: boolean }>(`/api/jobs/${id}`, { method: "DELETE" }),
  uploadJobs: (file: File, countryId: string) => {
    const body = new FormData();
    body.append("file", file);
    body.append("country_id", countryId);
    return request<{ created: number; skipped: string[]; skipped_count: number; columns: string[]; jobs: Job[] }>("/api/jobs/upload", {
      method: "POST",
      body,
    });
  },
  preview: (jobIds: string[], countryId: string, resumeMode: ResumeMode) =>
    request<Preview[]>("/api/jobs/preview", {
      method: "POST",
      body: JSON.stringify({ job_ids: jobIds, country_id: countryId, resume_mode: resumeMode }),
    }),
  startSend: (
    dryRun: boolean,
    items: Array<{ job_id: string; subject?: string; body?: string; resume_mode?: ResumeMode; resume_id?: string; country_id?: string }>,
  ) => request<Run>("/api/sends", { method: "POST", body: JSON.stringify({ dry_run: dryRun, items }) }),
  sendRun: (id: string) => request<Run>(`/api/sends/runs/${id}`),
  activeRun: () => request<Run | null>("/api/sends/runs/active"),
};
