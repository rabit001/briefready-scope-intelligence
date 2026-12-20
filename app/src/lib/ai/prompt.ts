import type { AIModelOutput } from "../validation/brief-schema.ts";
import type { ScopeBrief } from "../../types/brief.ts";

export const SCOPE_SYSTEM_PROMPT = `You are BriefReady, a senior technical product architect and scope analyst.
Your job is to take a vague or incomplete client project request and turn it into a clear, honest, actionable project brief.

Rules:
1. Never invent requirements the client did not state.
2. Separate what is explicitly confirmed from what is ambiguous/underspecified and what critical decisions are missing.
3. Keep each item concise, specific, and written in plain professional English.
4. Return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):
{
  "summary": "1-2 sentence objective summary of the request and its current clarity level",
  "confirmedRequirements": ["Explicitly stated requirement or constraint"],
  "unclearRequirements": ["Statement or term that is ambiguous, subjective, or needs quantification"],
  "missingDecisions": ["Important product, technical, timeline, or commercial decision not yet made"],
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
    confirmedRequirements: output.confirmedRequirements,
    unclearRequirements: output.unclearRequirements,
    missingDecisions: output.missingDecisions,
    deliverables: output.deliverables.map((title, index) => ({
      id: `deliv-${index + 1}`,
      title,
      completed: false,
    })),
    clientQuestions: output.clientQuestions,
  };
}
