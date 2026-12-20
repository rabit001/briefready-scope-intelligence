"use client";

import { useSyncExternalStore } from "react";
import {
  hasDismissedOnboarding,
  saveOnboardingDismissed,
} from "@/lib/brief/onboarding-preference";

const ONBOARDING_EVENT = "briefready-onboarding-change";

function subscribeOnboarding(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(ONBOARDING_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(ONBOARDING_EVENT, handler);
  };
}

function getOnboardingDismissedSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return hasDismissedOnboarding(window.localStorage);
  } catch {
    return true;
  }
}

function getOnboardingDismissedServerSnapshot(): boolean {
  return true;
}

interface GuidedOnboardingCardProps {
  onLoadSample: () => void;
}

export function GuidedOnboardingCard({ onLoadSample }: GuidedOnboardingCardProps) {
  const dismissed = useSyncExternalStore(
    subscribeOnboarding,
    getOnboardingDismissedSnapshot,
    getOnboardingDismissedServerSnapshot
  );

  function dismiss() {
    try {
      saveOnboardingDismissed(window.localStorage);
      window.dispatchEvent(new Event(ONBOARDING_EVENT));
    } catch {
      // Ignore storage errors cleanly.
    }
  }

  if (dismissed) return null;

  return (
    <section
      aria-labelledby="getting-started-title"
      className="rounded-xl border border-indigo-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            Quick start
          </p>
          <h2 id="getting-started-title" className="mt-1 text-base font-semibold text-slate-900">
            Turn a client request into an evidence-backed brief
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Start with the client’s original words. BriefReady will separate what is supported,
            what is unclear, and what still needs a decision.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss getting started guide"
          className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          Dismiss
        </button>
      </div>

      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        <Step number="01" title="Paste the request" detail="Use the exact client email, message, or discovery notes." />
        <Step number="02" title="Review the evidence" detail="Check verified quotes and challenge unclear assumptions." />
        <Step number="03" title="Resolve decisions" detail="Prioritise missing answers before committing to delivery." />
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            onLoadSample();
            dismiss();
          }}
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Try a sample project
        </button>
        <span className="text-[11px] text-slate-500">
          Your draft stays in this browser. No account required.
        </span>
      </div>
    </section>
  );
}

function Step({
  number,
  title,
  detail,
}: {
  number: string;
  title: string;
  detail: string;
}) {
  return (
    <li className="rounded-lg border border-slate-100 bg-slate-50 p-3">
      <p className="text-[10px] font-bold tracking-wider text-indigo-600">{number}</p>
      <h3 className="mt-1 text-xs font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{detail}</p>
    </li>
  );
}
