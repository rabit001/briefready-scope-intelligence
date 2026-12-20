"use client";

import { useState } from "react";

type Tone = "emerald" | "amber" | "rose" | "indigo";

const TONE_STYLES: Record<
  Tone,
  { badge: string; border: string; dot: string; heading: string }
> = {
  emerald: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    border: "border-t-4 border-t-emerald-500",
    dot: "bg-emerald-500",
    heading: "text-emerald-950",
  },
  amber: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    border: "border-t-4 border-t-amber-500",
    dot: "bg-amber-500",
    heading: "text-amber-950",
  },
  rose: {
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    border: "border-t-4 border-t-rose-500",
    dot: "bg-rose-500",
    heading: "text-rose-950",
  },
  indigo: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    border: "border-t-4 border-t-indigo-500",
    dot: "bg-indigo-500",
    heading: "text-slate-900",
  },
};

interface EditableListCardProps {
  title: string;
  subtitle: string;
  items: string[];
  tone: Tone;
  numbered?: boolean;
  addPlaceholder: string;
  emptyMessage: string;
  onChange: (nextItems: string[]) => void;
}

export function EditableListCard({
  title,
  subtitle,
  items,
  tone,
  numbered = false,
  addPlaceholder,
  emptyMessage,
  onChange,
}: EditableListCardProps) {
  const [newItem, setNewItem] = useState("");
  const styles = TONE_STYLES[tone];

  function handleUpdate(index: number, value: string) {
    const next = [...items];
    next[index] = value;
    onChange(next);
  }

  function handleRemove(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onChange([...items, trimmed]);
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
        <ul className="mt-4 space-y-2">
          {items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="group flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 focus-within:border-indigo-300 focus-within:bg-white"
            >
              {numbered ? (
                <span className="mt-1.5 w-5 shrink-0 text-xs font-semibold text-slate-400">
                  {index + 1}.
                </span>
              ) : (
                <span
                  className={`mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
                />
              )}
              <textarea
                aria-label={`${title} item ${index + 1}`}
                rows={2}
                value={item}
                onChange={(e) => handleUpdate(index, e.target.value)}
                onBlur={(e) => {
                  const trimmed = e.target.value.trim();
                  if (!trimmed) {
                    handleRemove(index);
                  } else if (trimmed !== item) {
                    handleUpdate(index, trimmed);
                  }
                }}
                className="w-full resize-y bg-transparent py-1 text-sm leading-relaxed text-slate-800 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Remove item ${index + 1} from ${title}`}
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
