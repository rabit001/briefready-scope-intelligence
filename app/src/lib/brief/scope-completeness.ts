import type { ScopeBrief } from "@/types/brief";

export interface ScopeCompleteness {
  score: number;
  verifiedConfirmed: number;
  unverifiedConfirmed: number;
  unclear: number;
  missing: number;
  total: number;
  resolved: number;
}

export function calculateScopeCompleteness(
  brief: Pick<
    ScopeBrief,
    "confirmedRequirements" | "unclearRequirements" | "missingDecisions"
  >
): ScopeCompleteness {
  const verifiedConfirmed = brief.confirmedRequirements.filter(
    (item) => item.evidenceVerified === true && Boolean(item.evidenceQuote?.trim())
  ).length;
  const unverifiedConfirmed =
    brief.confirmedRequirements.length - verifiedConfirmed;
  const unclear = brief.unclearRequirements.length;
  const missing = brief.missingDecisions.length;
  const total =
    brief.confirmedRequirements.length + unclear + missing;
  const resolved = verifiedConfirmed;
  const score = total === 0 ? 0 : Math.round((resolved / total) * 100);

  return {
    score,
    verifiedConfirmed,
    unverifiedConfirmed,
    unclear,
    missing,
    total,
    resolved,
  };
}

export function getScopeCompletenessLabel(score: number): string {
  if (score >= 80) return "Strong evidence coverage";
  if (score >= 50) return "Partially defined";
  return "Needs clarification";
}
