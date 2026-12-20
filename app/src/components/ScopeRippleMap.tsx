"use client";

import type { ScopeRippleItem } from "@/types/brief";

interface ScopeRippleMapProps {
  ripples: ScopeRippleItem[];
}

export function ScopeRippleMap({ ripples }: ScopeRippleMapProps) {
  if (ripples.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-slate-200 border-t-4 border-t-purple-500 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Scope Ripple Map
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Downstream areas potentially affected by unresolved decisions.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-purple-800">
          Possible impacts only — not approved requirements
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ripples.map((ripple) => (
          <div
            key={ripple.id}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
                {ripple.targetArea}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                Possible impact
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-slate-700">
              {ripple.possibleImpact}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Triggered by: {ripple.source}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
