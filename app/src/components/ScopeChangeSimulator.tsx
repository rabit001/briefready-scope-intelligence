"use client";

import { useState } from "react";
import type {
  ScopeBrief,
  ScopeChangeDecision,
  ScopeChangeImpact,
} from "@/types/brief";

interface ScopeChangeSimulatorProps {
  brief: ScopeBrief;
  onAddSimulation: (impact: ScopeChangeImpact) => void;
  onUpdateDecision: (id: string, decision: ScopeChangeDecision) => void;
}

export function ScopeChangeSimulator({
  brief,
  onAddSimulation,
  onUpdateDecision,
}: ScopeChangeSimulatorProps) {
  const [proposedChange, setProposedChange] = useState("");
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const simulations = brief.scopeChanges ?? [];
  const impact =
    (selectedId ? simulations.find((s) => s.id === selectedId) : undefined) ??
    (simulations.length > 0 ? simulations[simulations.length - 1] : null);

  async function handleSimulate(e: React.FormEvent) {
    e.preventDefault();
    if (isSimulating) return;
    const trimmed = proposedChange.trim();
    if (trimmed.length < 5) {
      setError("Please enter at least 5 characters describing the proposed change.");
      return;
    }

    setError(null);
    setIsSimulating(true);
    try {
      const res = await fetch("/api/simulate-change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposedChange: trimmed, brief }),
      });
      const data = (await res.json()) as {
        impact?: ScopeChangeImpact;
        error?: string;
      };
      if (!res.ok || !data.impact) {
        throw new Error(data.error || `Simulation failed (${res.status}).`);
      }
      onAddSimulation(data.impact);
      setSelectedId(data.impact.id);
      setProposedChange("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to simulate scope change."
      );
    } finally {
      setIsSimulating(false);
    }
  }

  function handleDecision(decision: "accepted" | "review" | "rejected") {
    if (!impact) return;
    onUpdateDecision(impact.id, decision);
  }

  return (
    <section className="rounded-xl border border-slate-200 border-t-4 border-t-indigo-600 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Scope Change Simulator
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Simulate a proposed client change against the current brief before
            accepting it. Original brief stays intact until approved.
          </p>
        </div>
        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
          What-if analysis
        </span>
      </div>

      <form onSubmit={handleSimulate} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          aria-label="Proposed scope change"
          value={proposedChange}
          onChange={(e) => {
            setProposedChange(e.target.value);
            if (error) setError(null);
          }}
          placeholder='e.g., "Add real-time order tracking"'
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
        />
        <button
          type="submit"
          disabled={isSimulating}
          className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {isSimulating ? "Simulating..." : "Simulate Change"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}

      {simulations.length > 0 && (
        <div className="mt-4" aria-label="Scope Change History">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Simulation History ({simulations.length})
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {simulations.map((item) => {
              const isSelected = item.id === impact?.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(item.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <span className="max-w-[200px] truncate font-medium">
                      {item.proposedChange}
                    </span>
                    <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                      {item.decision}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {impact && (
        <div className="mt-4 space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900">
              {impact.summary}
            </p>
            <span className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
              Status: {impact.decision}
            </span>
          </div>

          {/* Before / After Comparison */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-md border border-slate-200 bg-white p-3 text-xs">
              <p className="font-semibold text-slate-700">Before (Current Brief)</p>
              <p className="mt-1 text-slate-600">
                Unclear/Unverified: {brief.unclearRequirements.length} • Missing
                Decisions: {brief.missingDecisions.length} • Questions:{" "}
                {brief.clientQuestions.length}
              </p>
            </div>
            <div className="rounded-md border border-indigo-200 bg-indigo-50/50 p-3 text-xs">
              <p className="font-semibold text-indigo-900">
                After (If Accepted)
              </p>
              <p className="mt-1 text-indigo-800">
                Unclear/Proposed:{" "}
                {brief.unclearRequirements.length +
                  impact.newOrModifiedRequirements.length}{" "}
                • Missing Decisions:{" "}
                {brief.missingDecisions.length +
                  impact.newUnansweredDecisions.length}{" "}
                • Questions:{" "}
                {brief.clientQuestions.length +
                  impact.clarificationQuestions.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <p className="font-semibold text-slate-800">
                New / Modified Requirements (Proposed)
              </p>
              <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                {impact.newOrModifiedRequirements.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-800">
                Affected Existing Requirements
              </p>
              <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                {impact.affectedExistingRequirements.length === 0 ? (
                  <li>None directly identified</li>
                ) : (
                  impact.affectedExistingRequirements.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))
                )}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-800">
                Affected Deliverables &amp; Dependencies (Possible Impacts)
              </p>
              <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                {[...impact.affectedDeliverables, ...impact.downstreamDependencies].map(
                  (d, i) => (
                    <li key={i}>{d}</li>
                  )
                )}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-800">
                Potential Risks &amp; Client Questions
              </p>
              <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                {impact.potentialRisks.map((r, i) => (
                  <li key={`risk-${i}`}>{r}</li>
                ))}
                {impact.clarificationQuestions.map((q, i) => (
                  <li key={`q-${i}`} className="text-indigo-900">
                    Ask: {q}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={impact.decision === "accepted"}
              onClick={() => handleDecision("accepted")}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Accept Change
            </button>
            <button
              type="button"
              onClick={() => handleDecision("review")}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              Send for Review
            </button>
            <button
              type="button"
              onClick={() => handleDecision("rejected")}
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
            >
              Reject Change
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
