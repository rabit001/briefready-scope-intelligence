"use client";

import { useState } from "react";
import type { MissingDecisionItem } from "@/types/brief";

interface DecisionPriorityRadarProps {
  items: MissingDecisionItem[];
  onChange: (nextItems: MissingDecisionItem[]) => void;
}

const SCORE_LEVELS = [1, 2, 3, 4, 5] as const;

function getPriorityBadge(score: number): { label: string; className: string } {
  if (score >= 16) {
    return {
      label: `P${score} Critical`,
      className: "border-rose-300 bg-rose-100 text-rose-800",
    };
  }
  if (score >= 9) {
    return {
      label: `P${score} High`,
      className: "border-amber-300 bg-amber-100 text-amber-800",
    };
  }
  return {
    label: `P${score} Normal`,
    className: "border-slate-200 bg-slate-100 text-slate-700",
  };
}

export function DecisionPriorityRadar({
  items,
  onChange,
}: DecisionPriorityRadarProps) {
  const [newDecision, setNewDecision] = useState("");

  const sortedItems = [...items].sort(
    (a, b) => b.impact * b.dependency - a.impact * a.dependency
  );

  function handleUpdate(id: string, patch: Partial<MissingDecisionItem>) {
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleRemove(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newDecision.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `miss-${Date.now()}`,
        text: trimmed,
        impact: 3,
        dependency: 3,
      },
    ]);
    setNewDecision("");
  }

  return (
    <section className="rounded-xl border border-slate-200 border-t-4 border-t-rose-500 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-rose-950">
            Missing Decisions &amp; Priority Radar
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked by Impact (1–5) × Dependency (1–5) as a prioritisation aid
            (not an AI certainty score). No source quotes are fabricated.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
          {items.length}
        </span>
      </div>

      {sortedItems.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          No missing decisions identified.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {sortedItems.map((item) => {
            const score = item.impact * item.dependency;
            const badge = getPriorityBadge(score);
            return (
              <li
                key={item.id}
                className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5 focus-within:border-indigo-300 focus-within:bg-white"
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-1 shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  <textarea
                    aria-label={`Missing decision: ${item.text}`}
                    rows={2}
                    value={item.text}
                    onChange={(e) =>
                      handleUpdate(item.id, { text: e.target.value })
                    }
                    onBlur={(e) => {
                      const trimmed = e.target.value.trim();
                      if (!trimmed) {
                        handleRemove(item.id);
                      } else if (trimmed !== item.text) {
                        handleUpdate(item.id, { text: trimmed });
                      }
                    }}
                    className="w-full resize-y bg-transparent py-0.5 text-sm leading-relaxed text-slate-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Remove missing decision "${item.text}"`}
                    className="mt-0.5 shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    >
                      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>

                <p className="mt-1.5 pl-1 text-xs text-slate-600">
                  <span className="font-medium text-slate-700">Why this priority:</span>{" "}
                  {item.rationale?.trim() ||
                    "Prioritisation aid: review impact on scope and downstream dependencies."}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-4 pl-1 text-xs text-slate-600">
                  <label className="inline-flex items-center gap-1.5">
                    <span className="font-medium">Impact:</span>
                    <select
                      aria-label={`Impact for ${item.text}`}
                      value={item.impact}
                      onChange={(e) =>
                        handleUpdate(item.id, {
                          impact: Number(e.target.value),
                        })
                      }
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-800"
                    >
                      {SCORE_LEVELS.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="inline-flex items-center gap-1.5">
                    <span className="font-medium">Dependency:</span>
                    <select
                      aria-label={`Dependency for ${item.text}`}
                      value={item.dependency}
                      onChange={(e) =>
                        handleUpdate(item.id, {
                          dependency: Number(e.target.value),
                        })
                      }
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-800"
                    >
                      {SCORE_LEVELS.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>

                  <span className="text-[11px] text-slate-400">
                    Score = {item.impact} × {item.dependency} = {score}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleAdd} className="mt-3 flex gap-2">
        <input
          type="text"
          value={newDecision}
          onChange={(e) => setNewDecision(e.target.value)}
          placeholder="Add missing decision..."
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
        />
        <button
          type="submit"
          disabled={!newDecision.trim()}
          className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </form>
    </section>
  );
}
