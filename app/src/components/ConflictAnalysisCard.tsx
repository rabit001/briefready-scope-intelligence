"use client";

import type { ConflictClassification, ConflictItem } from "@/types/brief";

const CLASSIFICATION_STYLES: Record<
  ConflictClassification,
  { label: string; badge: string }
> = {
  contradiction: {
    label: "Contradiction",
    badge: "border-rose-300 bg-rose-100 text-rose-800",
  },
  tradeoff: {
    label: "Potential Trade-off",
    badge: "border-amber-300 bg-amber-100 text-amber-900",
  },
  unresolved_constraint: {
    label: "Unresolved Constraint",
    badge: "border-slate-300 bg-slate-100 text-slate-800",
  },
};

interface ConflictAnalysisCardProps {
  conflicts: ConflictItem[];
}

export function ConflictAnalysisCard({ conflicts }: ConflictAnalysisCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 border-t-4 border-t-orange-500 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Conflict &amp; Constraint Analysis
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Distinguishes direct contradictions from potential trade-offs and
            unresolved constraints without auto-resolving scope.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-800">
          {conflicts.length}
        </span>
      </div>

      {conflicts.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          No direct contradictions or constraint trade-offs detected in this
          request.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {conflicts.map((conflict) => {
            const style = CLASSIFICATION_STYLES[conflict.classification];
            return (
              <li
                key={conflict.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    {conflict.title}
                  </h4>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                  >
                    {style.label}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-md border border-slate-200 bg-white p-2.5 text-xs">
                    <p className="font-medium text-slate-800">
                      {conflict.statementA}
                    </p>
                    {conflict.evidenceQuoteA && (
                      <p className="mt-1 italic text-slate-500">
                        &ldquo;{conflict.evidenceQuoteA}&rdquo;
                      </p>
                    )}
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-2.5 text-xs">
                    <p className="font-medium text-slate-800">
                      {conflict.statementB}
                    </p>
                    {conflict.evidenceQuoteB && (
                      <p className="mt-1 italic text-slate-500">
                        &ldquo;{conflict.evidenceQuoteB}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-slate-700">
                  <span className="font-semibold">Why it may conflict:</span>{" "}
                  {conflict.explanation}
                </p>
                <p className="mt-1 text-xs text-indigo-900">
                  <span className="font-semibold">Ask the client:</span>{" "}
                  {conflict.clarificationQuestion}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
