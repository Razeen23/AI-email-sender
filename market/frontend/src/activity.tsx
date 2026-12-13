import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import type { Run } from "./types";

type Task = { id: number; label: string };

type Activity = {
  run: Run | null;
  tasks: Task[];
  scanning: number;
  scanTick: number;
  trackRun: (run: Run) => void;
  dismissRun: () => void;
  track: <T>(label: string, work: Promise<T>) => Promise<T>;
  refreshScans: () => void;
};

const ActivityContext = createContext<Activity | null>(null);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [run, setRun] = useState<Run | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [scanning, setScanning] = useState(0);
  const [scanTick, setScanTick] = useState(0);
  const nextId = useRef(1);
  const lastPending = useRef(0);

  const refreshScans = useCallback(() => {
    api
      .resumes()
      .then((list) => {
        const pending = list.filter((resume) => resume.scan_status === "pending").length;
        if (pending !== lastPending.current) setScanTick((tick) => tick + 1);
        lastPending.current = pending;
        setScanning(pending);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    api
      .activeRun()
      .then((active) => active && setRun(active))
      .catch(() => undefined);
    refreshScans();
  }, [refreshScans]);

  const runId = run?.id;
  const running = run?.status === "running";
  useEffect(() => {
    if (!runId || !running) return;
    const timer = window.setInterval(() => {
      api.sendRun(runId).then(setRun).catch(() => undefined);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [runId, running]);

  useEffect(() => {
    if (!scanning) return;
    const timer = window.setInterval(refreshScans, 3000);
    return () => window.clearInterval(timer);
  }, [scanning, refreshScans]);

  const track = useCallback(<T,>(label: string, work: Promise<T>) => {
    const id = nextId.current++;
    setTasks((current) => [...current, { id, label }]);
    return work.finally(() => setTasks((current) => current.filter((task) => task.id !== id)));
  }, []);

  const value: Activity = {
    run,
    tasks,
    scanning,
    scanTick,
    trackRun: setRun,
    dismissRun: () => setRun(null),
    track,
    refreshScans,
  };

  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity() {
  const value = useContext(ActivityContext);
  if (!value) throw new Error("useActivity must be used inside ActivityProvider");
  return value;
}
