"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ConflictAnalysisCard } from "@/components/ConflictAnalysisCard";
import { ScopeChangeSimulator } from "@/components/ScopeChangeSimulator";
import { DecisionPriorityRadar } from "@/components/DecisionPriorityRadar";
import { DeliverablesCard } from "@/components/DeliverablesCard";
import { EditableListCard } from "@/components/EditableListCard";
import { EvidenceLedgerCard } from "@/components/EvidenceLedgerCard";
import { ScopeRippleMap } from "@/components/ScopeRippleMap";
import { ScopeCompletenessCard } from "@/components/ScopeCompletenessCard";
import { GuidedOnboardingCard } from "@/components/GuidedOnboardingCard";
import {
  formatElapsedSeconds,
  getAnalysisStageLabel,
  getEstimatedTargetSeconds,
  getRemainingEstimateLabel,
} from "@/lib/brief/analysis-timer";
import { formatBriefAsMarkdown } from "@/lib/brief/format-brief";
import {
  clearDraft,
  getDraftServerSnapshot,
  getDraftSnapshot,
  parseDraftJson,
  saveDraft,
  subscribeDraft,
} from "@/lib/brief/storage";
import {
  AnalyzeRequestSchema,
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
} from "@/lib/validation/brief-schema";
import type {
  AnalyzeResponse,
  BriefDraft,
  ScopeBrief,
  ScopeChangeDecision,
  ScopeChangeImpact,
} from "@/types/brief";

const SAMPLE_REQUESTS: Array<{ label: string; text: string }> = [
  {
    label: "SaaS Client Portal",
    text: "We need a modern client portal where our B2B customers can log in, view project invoices, download reports, and message our account managers. It should feel fast and clean like Linear, support Stripe billing later, and launch ASAP.",
  },
  {
    label: "AI Support Assistant",
    text: "Build an AI-powered support chatbot for our Shopify store that answers order questions, handles returns, and escalates complex tickets to Zendesk. Needs to be mobile-friendly and ready before Q4.",
  },
  {
    label: "Booking Marketplace",
    text: "We want a two-sided booking app like Airbnb for local fitness studios. Studios should manage schedules and payouts, and members should book classes on web or mobile. Budget and hosting aren't decided yet.",
  },
];

export function BriefWorkspace() {
  const rawDraft = useSyncExternalStore(
    subscribeDraft,
    getDraftSnapshot,
    getDraftServerSnapshot
  );
  const draft = useMemo<BriefDraft>(
    () =>
      parseDraftJson(rawDraft) ?? {
        projectRequest: "",
        brief: null,
        mode: null,
        provider: null,
        model: null,
        notice: undefined,
        updatedAt: "",
      },
    [rawDraft]
  );

  const { projectRequest, brief: savedBrief, mode, provider, model, notice } = draft;
  const brief =
    savedBrief &&
    savedBrief.originalRequest.trim() === projectRequest.trim()
      ? savedBrief
      : null;

  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [durationHistoryMs, setDurationHistoryMs] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isLoading) return;
    const intervalId = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [isLoading]);

  function updateDraft(patch: Partial<BriefDraft>) {
    saveDraft({
      ...draft,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleAnalyse(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (isLoading) return;
    setError(null);
    setCopyStatus("idle");

    const parsed = AnalyzeRequestSchema.safeParse({ projectRequest });
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Please check your project request."
      );
      return;
    }

    setValidationError(null);
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    updateDraft({
      brief: null,
      mode: null,
      provider: null,
      model: null,
      notice: undefined,
    });
    setElapsedSec(0);
    setIsLoading(true);
    const requestStartMs = Date.now();

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectRequest: parsed.data.projectRequest }),
        signal: controller.signal,
      });

      let data: (Partial<AnalyzeResponse> & { error?: string }) | null = null;
      try {
        data = (await res.json()) as Partial<AnalyzeResponse> & {
          error?: string;
        };
      } catch {
        data = null;
      }

      if (!res.ok || !data?.brief || !data?.mode) {
        throw new Error(
          data?.error || `Request failed with status ${res.status}.`
        );
      }

      setDurationHistoryMs((prev) =>
        [...prev, Date.now() - requestStartMs].slice(-10)
      );
      updateDraft({
        brief: data.brief,
        mode: data.mode,
        provider: data.provider ?? null,
        model: data.model ?? null,
        notice: data.notice,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while analysing the request."
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  }

  async function handleCopyBrief() {
    if (!brief) return;
    const markdown = formatBriefAsMarkdown(brief, mode);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2000);
    } catch {
      setCopyStatus("error");
    }
  }

  function handleDownloadBrief() {
    if (!brief) return;
    const markdown = formatBriefAsMarkdown(brief, mode);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "briefready-scope-brief.md";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleReset() {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
    setError(null);
    setValidationError(null);
    setCopyStatus("idle");
    clearDraft();
  }

  function updateBrief(patch: Partial<ScopeBrief>) {
    if (!brief) return;
    updateDraft({ brief: { ...brief, ...patch } });
  }

  function handleAddSimulation(impact: ScopeChangeImpact) {
    if (!brief) return;
    updateBrief({
      scopeChanges: [...(brief.scopeChanges ?? []), impact],
    });
  }

  function handleUpdateScopeChangeDecision(
    id: string,
    decision: ScopeChangeDecision
  ) {
    if (!brief) return;
    const existing = brief.scopeChanges ?? [];
    const target = existing.find((c) => c.id === id);
    if (!target) return;

    const updatedChanges = existing.map((c) =>
      c.id === id ? { ...c, decision } : c
    );

    if (decision === "accepted" && target.decision !== "accepted") {
      const proposedItems = target.newOrModifiedRequirements.map(
        (text, idx) => ({
          id: `${target.id}-req-${idx + 1}`,
          text,
          evidenceQuote: null,
          evidenceVerified: false,
        })
      );
      updateBrief({
        scopeChanges: updatedChanges,
        unclearRequirements: [...brief.unclearRequirements, ...proposedItems],
        missingDecisions: [
          ...brief.missingDecisions,
          ...target.newUnansweredDecisions,
        ],
        clientQuestions: [
          ...brief.clientQuestions,
          ...target.clarificationQuestions,
        ],
      });
      return;
    }

    updateBrief({ scopeChanges: updatedChanges });
  }

  const trimmedLength = projectRequest.trim().length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"
                  strokeLinecap="round"
                />
                <rect x="9" y="3" width="6" height="4" rx="1" />
                <path d="M9 12h6M9 16h4" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  BriefReady
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  Scope Intelligence
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                Turn vague client requests into structured, client-ready briefs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {mode && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  mode === "ai"
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    mode === "ai" ? "bg-indigo-600" : "bg-amber-500"
                  }`}
                />
                {mode === "ai"
                  ? `AI (${provider ?? "server"})`
                  : "Demo Mode (No AI Key)"}
              </span>
            )}

            {(projectRequest || brief) && (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                New Brief
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Request Input */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            {!brief && !isLoading && (
              <GuidedOnboardingCard
                onLoadSample={() => {
                  updateDraft({ projectRequest: SAMPLE_REQUESTS[0].text });
                  setValidationError(null);
                }}
              />
            )}
            <form
              onSubmit={handleAnalyse}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="project-request"
                  className="text-sm font-semibold text-slate-900"
                >
                  Client Project Request
                </label>
                <span className="text-xs text-slate-400">
                  {trimmedLength.toLocaleString()} /{" "}
                  {MAX_REQUEST_LENGTH.toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Paste an email, Slack message, or discovery note. BriefReady
                separates facts from assumptions.
              </p>

              <textarea
                id="project-request"
                rows={8}
                value={projectRequest}
                onChange={(e) => {
                  updateDraft({ projectRequest: e.target.value });
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g., We need a modern B2B portal where clients can log in, pay invoices, and track project milestones. Needs to launch next month..."
                className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
              />

              {validationError && (
                <p
                  role="alert"
                  className="mt-2 text-xs font-medium text-rose-600"
                >
                  {validationError}
                </p>
              )}

              <div className="mt-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Try a sample request
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        updateDraft({ projectRequest: sample.text });
                        setValidationError(null);
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  Min {MIN_REQUEST_LENGTH} chars • Draft auto-saved
                </span>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <svg
                        className="h-4 w-4 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                        />
                      </svg>
                      Analysing...
                    </>
                  ) : (
                    "Analyse Scope"
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Results Workspace */}
          <div className="min-w-0 lg:col-span-7 space-y-5">
            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
              >
                <div>
                  <p className="font-semibold">Analysis failed</p>
                  <p className="mt-0.5 text-xs text-rose-800">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAnalyse()}
                  className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                >
                  Retry
                </button>
              </div>
            )}

            {isLoading && (
              <div
                role="status"
                aria-live="polite"
                aria-label="Analysing project request"
                className="space-y-4 rounded-xl border border-indigo-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-600" />
                    <span className="text-sm font-semibold text-slate-900">
                      {getAnalysisStageLabel(elapsedSec)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="rounded-md bg-indigo-50 px-2 py-1 font-mono font-semibold text-indigo-700">
                      {formatElapsedSeconds(elapsedSec)}
                    </span>
                    <span className="text-slate-500">
                      {getRemainingEstimateLabel(
                        elapsedSec,
                        getEstimatedTargetSeconds(durationHistoryMs)
                      )}
                    </span>
                  </div>
                </div>
                <div className="h-20 w-full animate-pulse rounded-lg bg-slate-100" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
                </div>
                <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
              </div>
            )}

            {!isLoading && !brief && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  >
                    <path
                      d="M9 12h6M9 16h6M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9l-6-6Z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M13 3v6h6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  Ready to structure your client brief
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                  Paste a client request on the left and click{" "}
                  <span className="font-medium text-slate-700">
                    Analyse Scope
                  </span>{" "}
                  to generate an editable brief.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                    <p className="text-xs font-semibold text-emerald-900">
                      1. Confirmed
                    </p>
                    <p className="mt-1 text-xs text-emerald-800/80">
                      Explicit features and constraints stated by the client.
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                    <p className="text-xs font-semibold text-amber-900">
                      2. Unclear
                    </p>
                    <p className="mt-1 text-xs text-amber-800/80">
                      Subjective terms and vague scope needing definition.
                    </p>
                  </div>
                  <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                    <p className="text-xs font-semibold text-rose-900">
                      3. Missing
                    </p>
                    <p className="mt-1 text-xs text-rose-800/80">
                      Critical technical, timeline, and commercial gaps.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!isLoading && brief && (
              <>
                {mode === "demo" && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    <span className="font-semibold">
                      Deterministic Demo Mode:
                    </span>{" "}
                    {notice ??
                      "No server AI API key is configured. This brief was generated by deterministic rule-based analysis, not an AI model."}
                  </div>
                )}

                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Editable Project Brief
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {brief.summary}
                      {model ? ` • ${model}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadBrief}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <path
                          d="M8 2.5v7.5m0 0L5 7m3 3 3-3M3 12.5h10"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Download (.md)
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyBrief}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      {copyStatus === "copied" ? (
                        <>
                          <svg
                            className="h-3.5 w-3.5 text-emerald-400"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path
                              d="M3 8.5l3 3 7-7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Copied Brief
                        </>
                      ) : (
                        <>
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          >
                            <rect x="5" y="5" width="8" height="9" rx="1.5" />
                            <path d="M3 11V3.5A1.5 1.5 0 0 1 4.5 2H11" />
                          </svg>
                          Copy Complete Brief
                        </>
                      )}
                    </button>
                    {copyStatus === "error" && (
                      <span className="text-xs text-rose-600">
                        Clipboard blocked
                      </span>
                    )}
                  </div>
                </div>

                {/* Unresolved Metadata Summary */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Target Timeline
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {brief.targetTimeline || "To be confirmed"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Target Budget
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {brief.targetBudget || "To be confirmed"}
                    </p>
                  </div>
                </div>

                {/* Original Request Quoted Verbatim */}
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Original Request (Quoted Verbatim)
                    </h3>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                      Source of truth
                    </span>
                  </div>
                  <blockquote className="mt-3 whitespace-pre-wrap rounded-lg border-l-4 border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
                    {brief.originalRequest}
                  </blockquote>
                </section>

                <ScopeCompletenessCard brief={brief} />

                {/* Evidence-Linked Scope Ledger */}
                <EvidenceLedgerCard
                  title="Confirmed Requirements"
                  subtitle="Explicitly stated requirements backed by verified source quotations."
                  items={brief.confirmedRequirements}
                  tone="emerald"
                  addPlaceholder="Add confirmed requirement..."
                  emptyMessage="No confirmed requirements listed. Add one below."
                  onChange={(confirmedRequirements) =>
                    updateBrief({ confirmedRequirements })
                  }
                />

                <EvidenceLedgerCard
                  title="Unclear Requirements"
                  subtitle="Ambiguous or subjective statements linked to their exact source wording."
                  items={brief.unclearRequirements}
                  tone="amber"
                  addPlaceholder="Add unclear item..."
                  emptyMessage="No unclear requirements flagged."
                  onChange={(unclearRequirements) =>
                    updateBrief({ unclearRequirements })
                  }
                />

                <DecisionPriorityRadar
                  items={brief.missingDecisions}
                  onChange={(missingDecisions) =>
                    updateBrief({ missingDecisions })
                  }
                />

                <ConflictAnalysisCard conflicts={brief.conflicts ?? []} />

                <ScopeRippleMap ripples={brief.scopeRipples} />

                <ScopeChangeSimulator
                  brief={brief}
                  onAddSimulation={handleAddSimulation}
                  onUpdateDecision={handleUpdateScopeChangeDecision}
                />

                {/* Deliverables Checklist */}
                <DeliverablesCard
                  deliverables={brief.deliverables}
                  onChange={(deliverables) => updateBrief({ deliverables })}
                />

                {/* Questions to Ask the Client */}
                <EditableListCard
                  title="Questions to Ask the Client"
                  subtitle="Targeted discovery questions to resolve ambiguity before quoting or building."
                  items={brief.clientQuestions}
                  tone="indigo"
                  numbered
                  addPlaceholder="Add client question..."
                  emptyMessage="No client questions listed."
                  onChange={(clientQuestions) =>
                    updateBrief({ clientQuestions })
                  }
                />
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
