import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDate } from "../api";
import PageHeader from "../components/PageHeader";
import type { ClientSummary } from "../types";

type Filter = "all" | "incomplete" | "no_mailbox" | "disabled";

const filters: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "incomplete", label: "Setup incomplete" },
  { value: "no_mailbox", label: "No mailbox" },
  { value: "disabled", label: "Disabled" },
];

export default function AdminClients() {
  const [clients, setClients] = useState<ClientSummary[] | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.adminClients().then(setClients).catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <p className="text-sm text-rose-600">{error}</p>;
  if (!clients) return <p className="text-sm text-slate-500">Loading clients…</p>;

  const query = search.trim().toLowerCase();
  const shown = clients.filter((client) => {
    if (query && !`${client.email} ${client.name}`.toLowerCase().includes(query)) return false;
    if (filter === "incomplete") return !client.setup_complete;
    if (filter === "no_mailbox") return !client.mailbox_connected;
    if (filter === "disabled") return client.is_disabled;
    return true;
  });

  return (
    <div className="page">
      <PageHeader title="Clients" description={`${clients.length} registered client${clients.length === 1 ? "" : "s"}.`} />
      <section className="card">
        <div className="flex flex-wrap items-center gap-3">
          <input className="field w-72" placeholder="Search by email or name" value={search} onChange={(event) => setSearch(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button key={item.value} type="button" className={filter === item.value ? "btn-primary" : "btn-secondary"} onClick={() => setFilter(item.value)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead>
              <tr>
                <th className="th">Client</th>
                <th className="th">Joined</th>
                <th className="th">Last sign-in</th>
                <th className="th">Setup</th>
                <th className="th">Resumes</th>
                <th className="th">Mailbox</th>
                <th className="th">Sent today</th>
                <th className="th">Sent total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((client) => (
                <tr key={client.id} className={client.is_disabled ? "opacity-50" : ""}>
                  <td className="td">
                    <Link to={`/admin/clients/${client.id}`} className="flex flex-col">
                      <span className="font-medium text-indigo-600">{client.name || "No name yet"}</span>
                      <span className="text-xs text-slate-500">{client.email}</span>
                      {client.is_disabled && <span className="text-xs text-rose-600">Disabled</span>}
                    </Link>
                  </td>
                  <td className="td">{formatDate(client.created_at)}</td>
                  <td className="td">{client.last_login_at ? formatDate(client.last_login_at) : "Never"}</td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${client.setup_complete ? "bg-emerald-500" : "bg-amber-500"}`}
                          style={{ width: `${client.setup_percent}%` }}
                        />
                      </div>
                      <span className={client.setup_complete ? "text-emerald-700" : "text-amber-700"}>{client.setup_percent}%</span>
                    </div>
                  </td>
                  <td className="td">{client.resume_count}/5</td>
                  <td className="td">{client.mailbox_connected ? "Connected" : "Not set"}</td>
                  <td className="td">{client.sent_today}</td>
                  <td className="td">{client.sent_total}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">No clients match.</p>}
        </div>
      </section>
    </div>
  );
}
