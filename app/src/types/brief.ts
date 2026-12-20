export type AnalysisMode = "ai" | "demo";

export interface DeliverableItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface ScopeBrief {
  originalRequest: string;
  summary: string;
  confirmedRequirements: string[];
  unclearRequirements: string[];
  missingDecisions: string[];
  deliverables: DeliverableItem[];
  clientQuestions: string[];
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
