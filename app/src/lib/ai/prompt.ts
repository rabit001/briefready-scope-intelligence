import type { AIModelOutput } from "../validation/brief-schema.ts";
import type { ScopeBrief } from "../../types/brief.ts";
import { sanitizeEvidenceItem } from "./evidence-validator.ts";

export const SCOPE_SYSTEM_PROMPT = `You are BriefReady, a senior scope analyst. Convert a vague client request into concise, evidence-linked JSON.

Rules:
- Never invent requirements.
- Confirmed & Unclear items MUST include an exact verbatim "evidenceQuote" substring from the request.
- Missing Decisions have NO quotes; score integer "impact" (1-5) and "dependency" (1-5).
- Use "To be confirmed" for unstated timeline/budget.
- Keep items concise; prioritize the most critical items first (aim for up to 5 per section, or more if needed so no critical requirement is lost).
- Return ONLY valid JSON:
{
  "summary": "1-sentence scope summary",
  "targetTimeline": "Stated timeline or 'To be confirmed'",
  "targetBudget": "Stated budget or 'To be confirmed'",
  "confirmedRequirements": [{ "text": "...", "evidenceQuote": "exact quote" }],
  "unclearRequirements": [{ "text": "...", "evidenceQuote": "exact quote" }],
  "missingDecisions": [{ "text": "...", "impact": 4, "dependency": 5 }],
  "scopeRipples": [{ "source": "...", "targetArea": "...", "possibleImpact": "..." }],
  "deliverables": ["..."],
  "clientQuestions": ["..."]
}`;

export function buildScopeUserPrompt(projectRequest: string): string {
  return `Request:\n"""\n${projectRequest}\n"""`;
}

export function mapModelOutputToScopeBrief(
  originalRequest: string,
  output: AIModelOutput
): ScopeBrief {
  return {
    originalRequest,
    summary: output.summary,
    targetTimeline: output.targetTimeline || "To be confirmed",
    targetBudget: output.targetBudget || "To be confirmed",
    confirmedRequirements: output.confirmedRequirements.map((item, index) =>
      sanitizeEvidenceItem(originalRequest, {
        id: `conf-${index + 1}`,
        text: item.text,
        evidenceQuote: item.evidenceQuote,
      })
    ),
    unclearRequirements: output.unclearRequirements.map((item, index) =>
      sanitizeEvidenceItem(originalRequest, {
        id: `unclear-${index + 1}`,
        text: item.text,
        evidenceQuote: item.evidenceQuote,
      })
    ),
    missingDecisions: output.missingDecisions.map((item, index) => ({
      id: `miss-${index + 1}`,
      text: item.text,
      impact: item.impact,
      dependency: item.dependency,
    })),
    scopeRipples: (output.scopeRipples ?? []).map((item, index) => ({
      id: `ripple-${index + 1}`,
      source: item.source,
      targetArea: item.targetArea,
      possibleImpact: item.possibleImpact,
    })),
    deliverables: output.deliverables.map((title, index) => ({
      id: `deliv-${index + 1}`,
      title,
      completed: false,
    })),
    clientQuestions: output.clientQuestions,
  };
}
