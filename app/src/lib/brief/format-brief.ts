import type { AnalysisMode, ScopeBrief } from "../../types/brief.ts";

function formatBullets(items: string[], emptyLabel: string): string {
  if (items.length === 0) {
    return `- _${emptyLabel}_`;
  }
  return items.map((item) => `- ${item}`).join("\n");
}

export function formatBriefAsMarkdown(
  brief: ScopeBrief,
  mode: AnalysisMode | null
): string {
  const modeLabel =
    mode === "ai" ? "AI Analysis" : mode === "demo" ? "Deterministic Demo Mode" : "Draft";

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

  const questionsText =
    brief.clientQuestions.length === 0
      ? "1. _No client questions listed_"
      : brief.clientQuestions.map((q, idx) => `${idx + 1}. ${q}`).join("\n");

  return [
    `# Project Scope Brief (${modeLabel})`,
    "",
    brief.summary ? `**Summary:** ${brief.summary}\n` : "",
    "## Original Request",
    quotedRequest,
    "",
    "## 1. Confirmed Requirements",
    formatBullets(brief.confirmedRequirements, "None confirmed yet"),
    "",
    "## 2. Unclear Requirements",
    formatBullets(brief.unclearRequirements, "None flagged"),
    "",
    "## 3. Missing Decisions",
    formatBullets(brief.missingDecisions, "None identified"),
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
