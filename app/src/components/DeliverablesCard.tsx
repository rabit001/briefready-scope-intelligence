"use client";

import { useState } from "react";
import type { DeliverableItem } from "@/types/brief";

interface DeliverablesCardProps {
  deliverables: DeliverableItem[];
  onChange: (nextDeliverables: DeliverableItem[]) => void;
}

export function DeliverablesCard({
  deliverables,
  onChange,
}: DeliverablesCardProps) {
  const [newTitle, setNewTitle] = useState("");
  const completedCount = deliverables.filter((d) => d.completed).length;

  function handleToggle(id: string) {
    onChange(
      deliverables.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  }

  function handleTitleChange(id: string, title: string) {
    onChange(
      deliverables.map((item) => (item.id === id ? { ...item, title } : item))
    );
  }

  function handleRemove(id: string) {
    onChange(deliverables.filter((item) => item.id !== id));
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onChange([
      ...deliverables,
      {
        id: `deliv-${Date.now()}`,
        title: trimmed,
        completed: false,
      },
    ]);
    setNewTitle("");
  }

  return (
    <section className="rounded-xl border border-slate-200 border-t-4 border-t-indigo-500 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Deliverables Checklist
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Track concrete outputs and edit scope milestones before sending.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
          {completedCount}/{deliverables.length} done
        </span>
      </div>

      {deliverables.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          No deliverables yet. Add one below.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {deliverables.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 focus-within:border-indigo-300 focus-within:bg-white"
            >
              <input
                type="checkbox"
                checked={item.completed}
                onChange={() => handleToggle(item.id)}
                aria-label={`Mark "${item.title}" as completed`}
                className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <input
                type="text"
                value={item.title}
                aria-label={`Deliverable title: ${item.title}`}
                onChange={(e) => handleTitleChange(item.id, e.target.value)}
                onBlur={(e) => {
                  const trimmed = e.target.value.trim();
                  if (!trimmed) {
                    handleRemove(item.id);
                  } else if (trimmed !== item.title) {
                    handleTitleChange(item.id, trimmed);
                  }
                }}
                className={`min-w-0 flex-1 bg-transparent text-sm focus:outline-none ${
                  item.completed
                    ? "text-slate-400 line-through"
                    : "text-slate-800"
                }`}
              />
              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                aria-label={`Remove deliverable "${item.title}"`}
                className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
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
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add deliverable milestone..."
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </form>
    </section>
  );
}
