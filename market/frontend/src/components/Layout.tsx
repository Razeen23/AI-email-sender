import {
  ArrowRight,
  FileText,
  Globe2,
  History,
  LayoutDashboard,
  LogOut,
  Bot,
  Mail,
  MailPlus,
  PenLine,
  Rocket,
  Send,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ActivityProvider } from "../activity";
import { api } from "../api";
import { useAuth } from "../auth";
import ProgressDock from "./ProgressDock";
import { clearSetupSeen, infoFor, nextStep, setupSeen, type SetupContext } from "../setup";
import type { AiSettings, Health, Mailbox, Setup } from "../types";

type NavItem = { to: string; label: string; icon: LucideIcon };

const sections: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Overview",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard },
      { to: "/setup", label: "Get started", icon: Rocket },
    ],
  },
  {
    title: "Apply",
    items: [
      { to: "/jobs", label: "Jobs", icon: Send },
      { to: "/send-one", label: "Send one email", icon: MailPlus },
      { to: "/history", label: "History", icon: History },
    ],
  },
  {
    title: "Your profile",
    items: [
      { to: "/profile", label: "Profile", icon: UserRound },
      { to: "/resumes", label: "Resumes", icon: FileText },
      { to: "/countries", label: "Countries", icon: Globe2 },
      { to: "/style", label: "Email style", icon: PenLine },
    ],
  },
  {
    title: "Settings",
    items: [
      { to: "/mailbox", label: "Mailbox", icon: Mail },
      { to: "/ai", label: "AI model", icon: Bot },
    ],
  },
];

function Dot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-slate-400">
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-emerald-400" : "bg-rose-400"}`} />
      {label}
    </span>
  );
}

function SetupGuideBar({ setup, pathname }: { setup: Setup; pathname: string }) {
  const next = nextStep(setup);
  if (!next) return null;
  const info = infoFor(next);
  const required = setup.steps.filter((step) => !step.optional);
  const onNextPage = pathname === next.link;
  const Icon = info.icon;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white px-5 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-sm font-medium text-slate-900">
          {onNextPage ? `Setup step: ${info.title}` : `Next: ${info.title}`}
          <span className="ml-2 font-normal text-slate-500">{info.description}</span>
        </p>
        <div className="flex items-center gap-3">
          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-indigo-100">
            <div className="h-full rounded-full bg-indigo-600 transition-all duration-700" style={{ width: `${setup.percent}%` }} />
          </div>
          <span className="text-xs font-medium text-indigo-700">
            {setup.percent}% set up · {required.filter((step) => step.done).length}/{required.length} steps
          </span>
        </div>
      </div>
      {onNextPage ? (
        <Link to="/setup" className="btn-secondary">
          Back to checklist
        </Link>
      ) : (
        <Link to={next.link} className="btn-primary gap-1.5">
          Continue <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function Shell() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [health, setHealth] = useState<Health | null>(null);
  const [ai, setAi] = useState<AiSettings | null>(null);
  const [mailbox, setMailbox] = useState<Mailbox | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);

  const impersonating = Boolean(user?.impersonated_by);

  const refreshSetup = useCallback(() => {
    api.setup().then(setSetup).catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshSetup();
  }, [pathname, refreshSetup]);

  useEffect(() => {
    if (!user || !setup || setup.complete || impersonating) return;
    if (pathname !== "/setup" && !setupSeen(user.id)) navigate("/setup", { replace: true });
  }, [user, setup, impersonating, pathname, navigate]);

  useEffect(() => {
    const load = () => {
      api.health().then(setHealth).catch(() => undefined);
      api.ai().then(setAi).catch(() => undefined);
      api.mailbox().then(setMailbox).catch(() => undefined);
    };
    load();
    const timer = window.setInterval(() => {
      load();
      refreshSetup();
    }, 20000);
    return () => window.clearInterval(timer);
  }, [refreshSetup]);

  const navSections = [
    ...sections,
    ...(user?.is_admin && !impersonating ? [{ title: "Admin", items: [{ to: "/admin", label: "Clients", icon: ShieldCheck }] }] : []),
  ];

  const signOut = () => {
    clearSetupSeen();
    api.logout().finally(() => setUser(null));
  };

  const returnToAdmin = () => {
    api
      .stopImpersonating()
      .then(() => window.location.assign("/admin"))
      .catch(() => window.location.assign("/login"));
  };

  const doneKeys = new Set(setup?.steps.filter((step) => step.done).map((step) => step.link));
  const showGuide = setup && !setup.complete && !["/", "/setup"].includes(pathname) && !pathname.startsWith("/admin");
  const context: SetupContext = { setup, refreshSetup };

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="flex w-64 shrink-0 flex-col gap-6 overflow-y-auto bg-slate-950 px-4 py-6 text-slate-100">
        <Link to="/" className="flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
            <Send className="h-4 w-4" />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-semibold tracking-tight">Apply Desk</span>
            <span className="text-xs text-slate-400">Job applications</span>
          </span>
        </Link>

        {setup && !setup.complete && (
          <Link to="/setup" className="flex flex-col gap-2 rounded-xl bg-slate-900 px-3 py-3 hover:bg-slate-800">
            <span className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">Setup progress</span>
              <span className="font-semibold text-indigo-300">{setup.percent}%</span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-slate-700">
              <span className="block h-full rounded-full bg-indigo-400 transition-all duration-700" style={{ width: `${setup.percent}%` }} />
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              Continue setup <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        )}

        <nav className="flex flex-1 flex-col gap-5">
          {navSections.map((section) => (
            <div key={section.title} className="flex flex-col gap-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{section.title}</p>
              {section.items.map((item) => {
                const Icon = item.icon;
                const showPercent = item.to === "/setup" && setup && !setup.complete;
                const stepDone = setup && !setup.complete && item.to !== "/" && item.to !== "/setup" && doneKeys.has(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                        isActive ? "bg-indigo-600 font-medium text-white" : "text-slate-300 hover:bg-slate-900 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {showPercent && <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">{setup.percent}%</span>}
                    {stepDone && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Setup step done" />}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="flex flex-col gap-3 border-t border-slate-800 pt-4">
          {health && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 px-1">
              <Dot ok={Boolean(mailbox?.configured)} label="Mailbox" />
              <Dot ok={Boolean(ai?.reachable)} label="AI" />
              <Dot ok={health.db_exists} label="Database" />
            </div>
          )}
          <div className="flex items-center gap-3 px-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold uppercase">
              {user?.email.slice(0, 1)}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs text-slate-300">{user?.email}</span>
            <button type="button" onClick={signOut} className="rounded-lg p-2 text-slate-400 hover:bg-slate-900 hover:text-white" title="Sign out" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {impersonating && (
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-amber-100 px-8 py-3 text-sm text-amber-900">
            <span>
              Viewing as <strong>{user?.email}</strong>. Live sends are blocked, and every change is logged.
            </span>
            <button type="button" className="btn-secondary" onClick={returnToAdmin}>
              Return to admin
            </button>
          </div>
        )}
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-8 py-6">
          {showGuide && <SetupGuideBar setup={setup} pathname={pathname} />}
          <Outlet context={context} />
        </div>
      </main>
    </div>
  );
}

export default function Layout() {
  return (
    <ActivityProvider>
      <ProgressDock />
      <Shell />
    </ActivityProvider>
  );
}
