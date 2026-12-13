import { Briefcase, FileText, Globe2, Link2, Mail, PenLine, UserRound, type LucideIcon } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import type { Setup, SetupStep } from "./types";

export type StepInfo = {
  title: string;
  description: string;
  minutes: number;
  icon: LucideIcon;
};

export const stepInfo: Record<string, StepInfo> = {
  profile: {
    title: "Personal details",
    description: "Your name, contact email and phone. They appear in every email you send.",
    minutes: 2,
    icon: UserRound,
  },
  links: {
    title: "Professional links",
    description: "LinkedIn, GitHub or a portfolio website, so recruiters can check your work.",
    minutes: 1,
    icon: Link2,
  },
  experience: {
    title: "Experience and skills",
    description: "Your work history, projects and skills. Upload a resume on the Profile page to fill this in automatically.",
    minutes: 5,
    icon: Briefcase,
  },
  countries: {
    title: "Target countries",
    description: "Where you are applying, with the location and phone number to show there.",
    minutes: 1,
    icon: Globe2,
  },
  resumes: {
    title: "Resumes",
    description: "Upload up to 5 resumes per country. Each is scanned for its role and skills.",
    minutes: 2,
    icon: FileText,
  },
  style: {
    title: "Email style",
    description: "Choose a tone, from very formal to Gen Z, and how your achievements are written.",
    minutes: 1,
    icon: PenLine,
  },
  mailbox: {
    title: "Connect your email",
    description: "Applications are sent from your own address. About 3 minutes with a Gmail app password.",
    minutes: 3,
    icon: Mail,
  },
};

export function infoFor(step: SetupStep): StepInfo {
  return stepInfo[step.key] ?? { title: step.label, description: "", minutes: 1, icon: FileText };
}

export function nextStep(setup: Setup | null): SetupStep | null {
  if (!setup) return null;
  return setup.steps.find((step) => !step.optional && !step.done) ?? setup.steps.find((step) => !step.done) ?? null;
}

const seenPrefix = "apply-desk-setup-seen:";

export function setupSeen(userId: string) {
  return sessionStorage.getItem(seenPrefix + userId) === "1";
}

export function markSetupSeen(userId: string) {
  sessionStorage.setItem(seenPrefix + userId, "1");
}

export function clearSetupSeen() {
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith(seenPrefix))
    .forEach((key) => sessionStorage.removeItem(key));
}

export type SetupContext = {
  setup: Setup | null;
  refreshSetup: () => void;
};

export function useSetup() {
  return useOutletContext<SetupContext>();
}
