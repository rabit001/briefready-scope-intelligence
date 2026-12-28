import { z } from "zod";

export const MIN_REQUEST_LENGTH = 15;
export const MAX_REQUEST_LENGTH = 10000;

export const AnalyzeRequestSchema = z.object({
  projectRequest: z
    .string({ error: "Project request must be text." })
    .trim()
    .min(
      MIN_REQUEST_LENGTH,
      `Please enter at least ${MIN_REQUEST_LENGTH} characters describing the client request.`
    )
    .max(
      MAX_REQUEST_LENGTH,
      `Project request must be ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`
    ),
});

const NonEmptyStringArraySchema = z.array(z.string().trim().min(1));

export const AIModelOutputSchema = z.object({
  summary: z.string().trim().min(1),
  targetTimeline: z.string().trim().min(1).optional(),
  targetBudget: z.string().trim().min(1).optional(),
  confirmedRequirements: z
    .array(
      z.object({
        text: z.string().trim().min(1),
        evidenceQuote: z.string().trim().min(1),
      })
    )
    .min(1),
  unclearRequirements: z.array(
    z.object({
      text: z.string().trim().min(1),
      evidenceQuote: z.string().trim().min(1),
    })
  ),
  missingDecisions: z.array(
    z.object({
      text: z.string().trim().min(1),
      impact: z.number().int().min(1).max(5),
      dependency: z.number().int().min(1).max(5),
      rationale: z.string().trim().min(1).optional(),
    })
  ),
  scopeRipples: z
    .array(
      z.object({
        source: z.string().trim().min(1),
        targetArea: z.string().trim().min(1),
        possibleImpact: z.string().trim().min(1),
      })
    )
    .optional(),
  conflicts: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        classification: z.enum([
          "contradiction",
          "tradeoff",
          "unresolved_constraint",
        ]),
        statementA: z.string().trim().min(1),
        statementB: z.string().trim().min(1),
        evidenceQuoteA: z.string().trim().nullable().optional(),
        evidenceQuoteB: z.string().trim().nullable().optional(),
        explanation: z.string().trim().min(1),
        clarificationQuestion: z.string().trim().min(1),
      })
    )
    .optional(),
  deliverables: NonEmptyStringArraySchema.min(1),
  clientQuestions: NonEmptyStringArraySchema.min(1),
});

export const EvidenceItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1),
  evidenceQuote: z.string().nullable().optional(),
  evidenceVerified: z.boolean().optional(),
});

export const MissingDecisionItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1),
  impact: z.number().int().min(1).max(5),
  dependency: z.number().int().min(1).max(5),
  rationale: z.string().optional(),
});

export const ScopeRippleItemSchema = z.object({
  id: z.string().min(1),
  source: z.string().trim().min(1),
  targetArea: z.string().trim().min(1),
  possibleImpact: z.string().trim().min(1),
});

export const DeliverableItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  completed: z.boolean(),
});

export const ConflictItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  classification: z.enum([
    "contradiction",
    "tradeoff",
    "unresolved_constraint",
  ]),
  statementA: z.string().trim().min(1),
  statementB: z.string().trim().min(1),
  evidenceQuoteA: z.string().nullable().optional(),
  evidenceQuoteB: z.string().nullable().optional(),
  explanation: z.string().trim().min(1),
  clarificationQuestion: z.string().trim().min(1),
});

export const ScopeChangeImpactSchema = z.object({
  id: z.string().min(1),
  proposedChange: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  newOrModifiedRequirements: z.array(z.string()),
  affectedExistingRequirements: z.array(z.string()),
  affectedDeliverables: z.array(z.string()),
  downstreamDependencies: z.array(z.string()),
  newUnansweredDecisions: z.array(MissingDecisionItemSchema),
  potentialRisks: z.array(z.string()),
  clarificationQuestions: z.array(z.string()),
  decision: z.enum(["pending", "accepted", "review", "rejected"]),
  createdAt: z.string(),
});

export const ScopeBriefSchema = z.object({
  originalRequest: z.string().min(1),
  summary: z.string(),
  targetTimeline: z.string(),
  targetBudget: z.string(),
  confirmedRequirements: z.array(EvidenceItemSchema),
  unclearRequirements: z.array(EvidenceItemSchema),
  missingDecisions: z.array(MissingDecisionItemSchema),
  conflicts: z.array(ConflictItemSchema).optional(),
  scopeRipples: z.array(ScopeRippleItemSchema),
  scopeChanges: z.array(ScopeChangeImpactSchema).optional(),
  deliverables: z.array(DeliverableItemSchema),
  clientQuestions: z.array(z.string()),
});

export const BriefDraftSchema = z.object({
  projectRequest: z.string(),
  brief: ScopeBriefSchema.nullable(),
  mode: z.enum(["ai", "demo"]).nullable(),
  provider: z.string().nullable(),
  model: z.string().nullable(),
  notice: z.string().optional(),
  updatedAt: z.string(),
});

export const SimulateChangeRequestSchema = z.object({
  proposedChange: z
    .string({ error: "Proposed change must be text." })
    .trim()
    .min(5, "Please enter at least 5 characters describing the proposed change.")
    .max(2000, "Proposed change must be 2,000 characters or fewer."),
  brief: ScopeBriefSchema,
});

export const AISimulateChangeOutputSchema = z.object({
  summary: z.string().trim().min(1),
  newOrModifiedRequirements: NonEmptyStringArraySchema.min(1),
  affectedExistingRequirements: z.array(z.string().trim().min(1)),
  affectedDeliverables: z.array(z.string().trim().min(1)),
  downstreamDependencies: z.array(z.string().trim().min(1)),
  newUnansweredDecisions: z.array(
    z.object({
      text: z.string().trim().min(1),
      impact: z.number().int().min(1).max(5),
      dependency: z.number().int().min(1).max(5),
      rationale: z.string().trim().min(1).optional(),
    })
  ),
  potentialRisks: z.array(z.string().trim().min(1)),
  clarificationQuestions: NonEmptyStringArraySchema.min(1),
});

export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;
export type AIModelOutput = z.infer<typeof AIModelOutputSchema>;
