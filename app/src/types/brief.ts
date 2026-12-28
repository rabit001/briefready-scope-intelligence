export type AnalysisMode = "ai" | "demo";

export interface EvidenceItem {
  id: string;
  text: string;
  evidenceQuote?: string | null;
  evidenceVerified?: boolean;
}

export interface MissingDecisionItem {
  id: string;
  text: string;
  impact: number; // 1-5
  dependency: number; // 1-5
  rationale?: string;
}

export type ConflictClassification =
  | "contradiction"
  | "tradeoff"
  | "unresolved_constraint";

export interface ConflictItem {
  id: string;
  title: string;
  classification: ConflictClassification;
  statementA: string;
  statementB: string;
  evidenceQuoteA?: string | null;
  evidenceQuoteB?: string | null;
  explanation: string;
  clarificationQuestion: string;
}

export interface ScopeRippleItem {
  id: string;
  source: string;
  targetArea: string;
  possibleImpact: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface ScopeBrief {
  originalRequest: string;
  summary: string;
  targetTimeline: string;
  targetBudget: string;
  confirmedRequirements: EvidenceItem[];
  unclearRequirements: EvidenceItem[];
  missingDecisions: MissingDecisionItem[];
  conflicts?: ConflictItem[];
  scopeRipples: ScopeRippleItem[];
  scopeChanges?: ScopeChangeImpact[];
  deliverables: DeliverableItem[];
  clientQuestions: string[];
}

export type ScopeChangeDecision = "pending" | "accepted" | "review" | "rejected";

export interface ScopeChangeImpact {
  id: string;
  proposedChange: string;
  summary: string;
  newOrModifiedRequirements: string[];
  affectedExistingRequirements: string[];
  affectedDeliverables: string[];
  downstreamDependencies: string[];
  newUnansweredDecisions: MissingDecisionItem[];
  potentialRisks: string[];
  clarificationQuestions: string[];
  decision: ScopeChangeDecision;
  createdAt: string;
}

export interface AnalyzeResponse {
  brief: ScopeBrief;
  mode: AnalysisMode;
  provider: string;
  model: string;
  notice?: string;
}

export interface BriefDraft {
  projectRequest: string;
  brief: ScopeBrief | null;
  mode: AnalysisMode | null;
  provider: string | null;
  model: string | null;
  notice?: string;
  updatedAt: string;
}
