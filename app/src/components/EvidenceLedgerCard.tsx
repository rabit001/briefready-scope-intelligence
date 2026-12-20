"use client";

import { useState } from "react";
import type { EvidenceItem } from "@/types/brief";
import { updateEvidenceItemText } from "@/lib/brief/evidence-editing";

type Tone = "emerald" | "amber";

const TONE_STYLES: Record<
  Tone,
  { badge: string; border: string; dot: string; heading: string; quoteBg: string }
> = {
  emerald: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    border: "border-t-4 border-t-emerald-500",
    dot: "bg-emerald-500",
    heading: "text-emerald-950",
    quoteBg: "border-emerald-200 bg-emerald-50/50 text-emerald-900",
  },
  amber: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    border: "border-t-4 border-t-amber-500",
    dot: "bg-amber-500",
    heading: "text-amber-950",
    quoteBg: "border-amber-200 bg-amber-50/50 text-amber-900",
  },
};

interface EvidenceLedgerCardProps {
  title: string;
  subtitle: string;
  items: EvidenceItem[];
  tone: Tone;
  addPlaceholder: string;
  emptyMessage: string;
  onChange: (nextItems: EvidenceItem[]) => void;
}

export function EvidenceLedgerCard({
  title,
  subtitle,
  items,
  tone,
  addPlaceholder,
  emptyMessage,
  onChange,
}: EvidenceLedgerCardProps) {
  const [newItem, setNewItem] = useState("");
  const styles = TONE_STYLES[tone];

  function handleUpdate(id: string, text: string) {
    onChange(items.map((item) => (item.id === id ? updateEvidenceItemText(item, text) : item)));
  }

  function handleRemove(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onChange([
      ...items,
      {
        id: `item-${Date.now()}`,
        text: trimmed,
        evidenceQuote: null,
        evidenceVerified: false,
      },
    ]);
    setNewItem("");
  }

  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-xs ${styles.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className={`text-base font-semibold ${styles.heading}`}>
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles.badge}`}
        >
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 focus-within:border-indigo-300 focus-within:bg-white"
            >
              <div className="flex items-start gap-2">
                <span
                  className={`mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
                />
                <textarea
                  aria-label={`${title}: ${item.text}`}
                  rows={2}
                  value={item.text}
                  onChange={(e) => handleUpdate(item.id, e.target.value)}
                  onBlur={(e) => {
                    const trimmed = e.target.value.trim();
                    if (!trimmed) {
                      handleRemove(item.id);
                    } else if (trimmed !== item.text) {
                      handleUpdate(item.id, trimmed);
                    }
                  }}
                  className="w-full resize-y bg-transparent py-1 text-sm leading-relaxed text-slate-800 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove "${item.text}"`}
                  className="mt-1 shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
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

              {item.evidenceVerified && item.evidenceQuote ? (
                <div
                  className={`mt-1.5 ml-3.5 rounded-md border px-2.5 py-1.5 text-xs ${styles.quoteBg}`}
                >
                  <span className="font-semibold">Verified quote:</span>{" "}
                  <span className="italic">&ldquo;{item.evidenceQuote}&rdquo;</span>
                </div>
              ) : (
                <div className="mt-1.5 ml-3.5 inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Unverified — source evidence not confirmed
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="mt-3 flex gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder={addPlaceholder}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
        />
        <button
          type="submit"
          disabled={!newItem.trim()}
          className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </form>
    </section>
  );
}
