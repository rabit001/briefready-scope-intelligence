"use client";

import { calculateScopeCompleteness, getScopeCompletenessLabel } from "@/lib/brief/scope-completeness";
import type { ScopeBrief } from "@/types/brief";

interface ScopeCompletenessCardProps {
  brief: Pick<ScopeBrief, "confirmedRequirements" | "unclearRequirements" | "missingDecisions">;
}

export function ScopeCompletenessCard({ brief }: ScopeCompletenessCardProps) {
  const result = calculateScopeCompleteness(brief);

  return (
    <section
      aria-labelledby="scope-completeness-title"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="scope-completeness-title" className="text-base font-semibold text-slate-900">
            Scope Evidence Coverage
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Measures how much of the tracked scope is supported by verified client evidence.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tabular-nums text-slate-900">{result.score}%</p>
          <p className="text-[11px] font-medium text-slate-500">{getScopeCompletenessLabel(result.score)}</p>
        </div>
      </div>

      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label="Verified scope evidence coverage"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={result.score}
      >
        <div
          className="h-full rounded-full bg-indigo-600 transition-[width]"
          style={{ width: `${result.score}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric label="Verified" value={result.verifiedConfirmed} tone="text-emerald-700" />
        <Metric label="Unverified" value={result.unverifiedConfirmed} tone="text-slate-700" />
        <Metric label="Unclear" value={result.unclear} tone="text-amber-700" />
        <Metric label="Missing" value={result.missing} tone="text-rose-700" />
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        Formula: verified confirmed requirements ÷ all tracked requirements and decisions.
        Unverified, unclear, and missing items remain outside the verified score. This is an
        evidence-coverage indicator, not a guarantee that the project is ready to build.
      </p>
    </section>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
      <p className={`text-lg font-semibold tabular-nums ${tone}`}>{value}</p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}
