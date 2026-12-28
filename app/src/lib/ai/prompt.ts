import type { AIModelOutput } from "../validation/brief-schema.ts";
import type { ScopeBrief } from "../../types/brief.ts";
import {
  sanitizeEvidenceItem,
  verifyEvidenceQuote,
} from "./evidence-validator.ts";

export const SCOPE_SYSTEM_PROMPT = `You are BriefReady, a senior scope analyst. Convert a vague client request into concise, evidence-linked JSON.

Rules:
- Never invent requirements.
- Confirmed & Unclear items MUST include an exact verbatim "evidenceQuote" substring from the request.
- Missing Decisions have NO quotes; score integer "impact" (1-5) and "dependency" (1-5), and include a concise "rationale" explaining why those scores were assigned and what downstream work is blocked.
- Use "To be confirmed" for unstated timeline/budget.
- Conflicts: evaluate EVERY constraint pair independently—(1) timeline vs scope, (2) budget vs scope, (3) third-party preferences/prohibitions vs integrations, (4) scalability vs missing infra targets. Include ALL that apply (classify preferences like "prefer not to" as "tradeoff"; reserve "contradiction" for explicit prohibitions). Return [] if none apply.
- Keep items concise; prioritize the most critical items first (aim for up to 5 per section, or more if needed so no critical requirement is lost).
- Return ONLY valid JSON:
{
  "summary": "1-sentence scope summary",
  "targetTimeline": "Stated timeline or 'To be confirmed'",
  "targetBudget": "Stated budget or 'To be confirmed'",
  "confirmedRequirements": [{ "text": "...", "evidenceQuote": "exact quote" }],
  "unclearRequirements": [{ "text": "...", "evidenceQuote": "exact quote" }],
  "missingDecisions": [{ "text": "...", "impact": 4, "dependency": 5, "rationale": "Why impact/dependency were scored and what is blocked" }],
  "conflicts": [{ "title": "...", "classification": "contradiction|tradeoff|unresolved_constraint", "statementA": "...", "statementB": "...", "evidenceQuoteA": "exact quote or null", "evidenceQuoteB": "exact quote or null", "explanation": "...", "clarificationQuestion": "..." }],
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
  const sanitizedConfirmed = output.confirmedRequirements.map((item, index) =>
    sanitizeEvidenceItem(originalRequest, {
      id: `conf-${index + 1}`,
      text: item.text,
      evidenceQuote: item.evidenceQuote,
    })
  );

  const verifiedConfirmed = sanitizedConfirmed.filter(
    (item) => item.evidenceVerified
  );
  const demotedUnverified = sanitizedConfirmed
    .filter((item) => !item.evidenceVerified)
    .map((item, index) => ({
      ...item,
      id: `demoted-${index + 1}`,
    }));

  const sanitizedUnclear = output.unclearRequirements.map((item, index) =>
    sanitizeEvidenceItem(originalRequest, {
      id: `unclear-${index + 1}`,
      text: item.text,
      evidenceQuote: item.evidenceQuote,
    })
  );

  return {
    originalRequest,
    summary: output.summary,
    targetTimeline: output.targetTimeline || "To be confirmed",
    targetBudget: output.targetBudget || "To be confirmed",
    confirmedRequirements: verifiedConfirmed,
    unclearRequirements: [...demotedUnverified, ...sanitizedUnclear],
    missingDecisions: output.missingDecisions.map((item, index) => ({
      id: `miss-${index + 1}`,
      text: item.text,
      impact: item.impact,
      dependency: item.dependency,
      rationale: item.rationale,
    })),
    conflicts: (output.conflicts ?? []).map((item, index) => ({
      id: `conflict-${index + 1}`,
      title: item.title,
      classification: item.classification,
      statementA: item.statementA,
      statementB: item.statementB,
      evidenceQuoteA: verifyEvidenceQuote(originalRequest, item.evidenceQuoteA)
        ? item.evidenceQuoteA!.trim()
        : null,
      evidenceQuoteB: verifyEvidenceQuote(originalRequest, item.evidenceQuoteB)
        ? item.evidenceQuoteB!.trim()
        : null,
      explanation: item.explanation,
      clarificationQuestion: item.clarificationQuestion,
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
