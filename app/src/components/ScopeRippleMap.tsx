"use client";

import { useState } from "react";
import type { ScopeRippleItem } from "@/types/brief";

interface ScopeRippleMapProps {
  ripples: ScopeRippleItem[];
}

export function ScopeRippleMap({ ripples }: ScopeRippleMapProps) {
  const [selectedSource, setSelectedSource] = useState<string | null>(null);

  const sources = Array.from(new Set(ripples.map((r) => r.source)));
  const activeSource =
    selectedSource && sources.includes(selectedSource) ? selectedSource : null;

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

      {ripples.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          No downstream scope ripples mapped for this brief yet.
        </p>
      ) : (
        <>
          <div
            className="mt-3 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter scope ripples by source"
          >
            <button
              type="button"
              onClick={() => setSelectedSource(null)}
              aria-pressed={activeSource === null}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                activeSource === null
                  ? "border-purple-400 bg-purple-100 text-purple-900"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              All sources ({ripples.length})
            </button>
            {sources.map((source) => {
              const isSelected = activeSource === source;
              return (
                <button
                  key={source}
                  type="button"
                  onClick={() =>
                    setSelectedSource(isSelected ? null : source)
                  }
                  aria-pressed={isSelected}
                  className={`max-w-full truncate rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                    isSelected
                      ? "border-purple-400 bg-purple-100 text-purple-900"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {source}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ripples.map((ripple) => {
              const isHighlighted =
                activeSource !== null && ripple.source === activeSource;
              const isDimmed =
                activeSource !== null && ripple.source !== activeSource;

              return (
                <div
                  key={ripple.id}
                  data-ripple-state={
                    isHighlighted
                      ? "highlighted"
                      : isDimmed
                      ? "dimmed"
                      : "default"
                  }
                  className={`rounded-lg border p-3.5 transition ${
                    isHighlighted
                      ? "border-purple-400 bg-purple-50/70 ring-1 ring-purple-300"
                      : isDimmed
                      ? "border-slate-200 bg-slate-50/50 opacity-45"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
                      {ripple.targetArea}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      Inferred • Possible impact
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-slate-700">
                    {ripple.possibleImpact}
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Triggered by: {ripple.source}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
