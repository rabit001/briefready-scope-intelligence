import type {
  AnalysisMode,
  EvidenceItem,
  MissingDecisionItem,
  ScopeBrief,
} from "../../types/brief.ts";

function formatEvidenceList(items: EvidenceItem[], emptyLabel: string): string {
  if (items.length === 0) return `- _${emptyLabel}_`;
  return items
    .map((item) => {
      const quote =
        item.evidenceVerified && item.evidenceQuote
          ? `\n  - Source quote: "${item.evidenceQuote}"`
          : "";
      return `- ${item.text}${quote}`;
    })
    .join("\n");
}

function formatMissingDecisions(items: MissingDecisionItem[]): string {
  if (items.length === 0) return "- _None identified_";
  const sorted = [...items].sort(
    (a, b) => b.impact * b.dependency - a.impact * a.dependency
  );
  return sorted
    .map((item) => {
      const rationaleLine = item.rationale
        ? `\n  - Rationale: ${item.rationale}`
        : "";
      return `- [Priority ${item.impact * item.dependency} = Impact ${item.impact} × Dependency ${item.dependency}] ${item.text}${rationaleLine}`;
    })
    .join("\n");
}

export function formatBriefAsMarkdown(
  brief: ScopeBrief,
  mode: AnalysisMode | null
): string {
  const modeLabel =
    mode === "ai"
      ? "AI Analysis"
      : mode === "demo"
      ? "Deterministic Demo Mode"
      : "Draft";

  const quotedRequest = brief.originalRequest
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");

  const deliverablesText =
    brief.deliverables.length === 0
      ? "- _No deliverables listed_"
      : brief.deliverables
          .map((item) => `- [${item.completed ? "x" : " "}] ${item.title}`)
          .join("\n");

  const conflictsText =
    !brief.conflicts || brief.conflicts.length === 0
      ? "- _No conflicts or trade-offs detected_"
      : brief.conflicts
          .map(
            (c) =>
              `- **[${c.classification.toUpperCase()}] ${c.title}**: ${c.explanation} (Question: ${c.clarificationQuestion})`
          )
          .join("\n");

  const ripplesText =
    brief.scopeRipples.length === 0
      ? "- _No scope ripples mapped_"
      : brief.scopeRipples
          .map(
            (r) =>
              `- **${r.targetArea}** (Possible impact from "${r.source}"): ${r.possibleImpact}`
          )
          .join("\n");

  const questionsText =
    brief.clientQuestions.length === 0
      ? "1. _No client questions listed_"
      : brief.clientQuestions.map((q, idx) => `${idx + 1}. ${q}`).join("\n");

  return [
    `# Project Scope Brief (${modeLabel})`,
    "",
    brief.summary ? `**Summary:** ${brief.summary}` : "",
    `**Target Timeline:** ${brief.targetTimeline || "To be confirmed"}`,
    `**Target Budget:** ${brief.targetBudget || "To be confirmed"}`,
    "",
    "## Original Request",
    quotedRequest,
    "",
    "## 1. Confirmed Requirements (Evidence-Linked)",
    formatEvidenceList(brief.confirmedRequirements, "None confirmed yet"),
    "",
    "## 2. Unclear Requirements (Evidence-Linked)",
    formatEvidenceList(brief.unclearRequirements, "None flagged"),
    "",
    "## 3. Missing Decisions (Decision Priority Radar)",
    formatMissingDecisions(brief.missingDecisions),
    "",
    "## Conflict & Constraint Analysis",
    conflictsText,
    "",
    "## Scope Ripple Map (Possible Impacts — Not Approved Requirements)",
    ripplesText,
    "",
    "## Deliverables Checklist",
    deliverablesText,
    "",
    "## Questions to Ask the Client",
    questionsText,
  ]
    .filter((line, index, arr) => !(line === "" && arr[index - 1] === ""))
    .join("\n");
}
