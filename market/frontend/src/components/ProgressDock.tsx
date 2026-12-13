import { CheckCircle2, Loader2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useActivity } from "../activity";

function Indeterminate({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
        {label}
      </span>
      <div className="h-1.5 overflow-hidden rounded-full bg-indigo-100">
        <div className="bar-indeterminate h-full w-1/3 rounded-full bg-indigo-600" />
      </div>
    </div>
  );
}

export default function ProgressDock() {
  const { run, tasks, scanning, dismissRun } = useActivity();
  if (!run && tasks.length === 0 && scanning === 0) return null;

  const running = run?.status === "running";
  const percent = run && run.total ? Math.round((run.processed / run.total) * 100) : 0;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-80 flex-col gap-2">
      {tasks.map((task) => (
        <div key={task.id} className="pointer-events-auto">
          <Indeterminate label={task.label} />
        </div>
      ))}
      {scanning > 0 && (
        <div className="pointer-events-auto">
          <Indeterminate label={`Scanning ${scanning} resume${scanning === 1 ? "" : "s"} for role and skills…`} />
        </div>
      )}
      {run && (
        <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
              {running ? <Loader2 className="h-4 w-4 animate-spin text-indigo-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              {running ? (run.dry_run ? "Dry run in progress" : "Sending applications") : run.dry_run ? "Dry run finished" : "Sending finished"}
            </span>
            {!running && (
              <button type="button" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={dismissRun} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-indigo-100">
            <div className={`h-full rounded-full transition-all duration-500 ${running ? "bg-indigo-600" : "bg-emerald-500"}`} style={{ width: `${percent}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            {run.processed}/{run.total} done · {run.dry_run ? `${run.dry_runs} dry runs` : `${run.sent} sent`} · {run.failed} failed
            {run.skipped ? ` · ${run.skipped} already sent` : ""}
          </p>
          {run.error && <p className="text-xs text-rose-600">{run.error}</p>}
          {!running && (
            <Link to="/history" className="text-xs font-medium text-indigo-600" onClick={dismissRun}>
              View in History
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
