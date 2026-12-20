import type { AIModelOutput } from "../validation/brief-schema.ts";
import type { ScopeBrief } from "../../types/brief.ts";
import { sanitizeEvidenceItem } from "./evidence-validator.ts";

export const SCOPE_SYSTEM_PROMPT = `You are BriefReady, a senior technical product architect and scope analyst.
Your job is to take a vague or incomplete client project request and turn it into an evidence-linked, honest, actionable project brief.

Rules:
1. Never invent requirements the client did not state.
2. Every Confirmed and Unclear item MUST include an exact verbatim "evidenceQuote" copied from the client request.
3. Missing Decisions must NEVER include quotations. Score each Missing Decision with integer "impact" (1-5) and "dependency" (1-5).
4. If timeline or budget is not explicitly stated, set "targetTimeline" / "targetBudget" to "To be confirmed".
5. Include "scopeRipples" showing how unclear items or missing decisions create possible impacts across scope areas.
6. Return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):
{
  "summary": "1-2 sentence objective summary of the request and its current clarity level",
  "targetTimeline": "Explicitly stated timeline or 'To be confirmed'",
  "targetBudget": "Explicitly stated budget or 'To be confirmed'",
  "confirmedRequirements": [
    { "text": "Explicitly stated requirement", "evidenceQuote": "exact substring from request" }
  ],
  "unclearRequirements": [
    { "text": "Ambiguous or subjective statement", "evidenceQuote": "exact substring from request" }
  ],
  "missingDecisions": [
    { "text": "Important decision not yet made", "impact": 4, "dependency": 5 }
  ],
  "scopeRipples": [
    { "source": "Missing/unclear item", "targetArea": "Affected area (e.g. Auth, Billing, Timeline)", "possibleImpact": "Possible downstream impact" }
  ],
  "deliverables": ["Concrete milestone or deliverable inferred from the confirmed scope"],
  "clientQuestions": ["Targeted question to ask the client to resolve unclear items or missing decisions"]
}`;

export function buildScopeUserPrompt(projectRequest: string): string {
  return `Analyse the following client project request and return the structured JSON brief:\n\n"""\n${projectRequest}\n"""`;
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
