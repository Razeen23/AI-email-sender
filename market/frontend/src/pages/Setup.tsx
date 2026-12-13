import { ArrowRight, Check, Clock, PartyPopper } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import ProgressRing from "../components/ProgressRing";
import { infoFor, markSetupSeen, nextStep, useSetup } from "../setup";

export default function Setup() {
  const { user } = useAuth();
  const { setup, refreshSetup } = useSetup();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) markSetupSeen(user.id);
    refreshSetup();
  }, [user, refreshSetup]);

  if (!setup) return <p className="text-sm text-slate-500">Loading…</p>;

  const required = setup.steps.filter((step) => !step.optional);
  const doneCount = required.filter((step) => step.done).length;
  const next = nextStep(setup);
  const minutesLeft = setup.steps.filter((step) => !step.done && !step.optional).reduce((sum, step) => sum + infoFor(step).minutes, 0);

  return (
    <div className="page">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 px-8 py-8 text-white shadow-lg">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/5" />
        <div className="relative flex flex-wrap items-center justify-between gap-8">
          <div className="flex max-w-xl flex-col gap-3">
            <p className="text-sm font-medium text-indigo-100">{setup.complete ? "Setup complete" : "Welcome to Apply Desk"}</p>
            <h1 className="text-3xl font-semibold tracking-tight">
              {setup.complete ? "You're ready to start applying" : "Let's get you ready to apply"}
            </h1>
            <p className="text-sm text-indigo-100">
              {setup.complete
                ? "Your details, resumes, writing style and mailbox are all set. You can change any of them later."
                : `Finish these steps once and every application will use your details, resumes and writing style. About ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"} left.`}
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              {setup.complete ? (
                <Link to="/jobs" className="btn gap-1.5 bg-white text-indigo-700 hover:bg-indigo-50">
                  Start applying <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  {next && (
                    <Link to={next.link} className="btn gap-1.5 bg-white text-indigo-700 hover:bg-indigo-50">
                      Continue: {infoFor(next).title} <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  <button type="button" className="btn text-indigo-100 hover:bg-white/10 hover:text-white" onClick={() => navigate("/")}>
                    Skip for now
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <ProgressRing percent={setup.percent} size={128} stroke={11} tone="dark" />
            <p className="text-xs text-indigo-100">
              {doneCount} of {required.length} steps done
            </p>
          </div>
        </div>
      </section>

      {setup.complete && (
        <p className="flex items-center gap-2 text-sm text-emerald-700">
          <PartyPopper className="h-4 w-4" /> Nice work. Head to Jobs to upload a spreadsheet or add your first job.
        </p>
      )}

      <ol className="flex flex-col gap-3">
        {setup.steps.map((step, index) => {
          const info = infoFor(step);
          const Icon = info.icon;
          const isNext = next?.key === step.key;
          return (
            <li
              key={step.key}
              className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white px-5 py-4 shadow-sm transition ${
                isNext ? "border-indigo-300 ring-4 ring-indigo-50" : "border-slate-200"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  step.done ? "bg-emerald-100 text-emerald-700" : isNext ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {step.done ? <Check className="h-5 w-5" /> : index + 1}
              </span>
              <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 sm:flex">
                <Icon className="h-5 w-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                  {info.title}
                  {step.optional && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">Optional</span>}
                  {step.done && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Done</span>}
                  {isNext && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">Up next</span>}
                </p>
                <p className="text-sm text-slate-500">{info.description}</p>
              </div>
              {!step.done && (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> {info.minutes} min
                </span>
              )}
              <Link to={step.link} className={isNext ? "btn-primary gap-1.5" : "btn-secondary"}>
                {step.done ? "Edit" : isNext ? "Start" : "Open"}
                {isNext && <ArrowRight className="h-4 w-4" />}
              </Link>
            </li>
          );
        })}
      </ol>

      {!setup.complete && (
        <p className="text-center text-xs text-slate-400">
          You can skip for now. This checklist opens each time you sign in until setup is complete.
        </p>
      )}
    </div>
  );
}
