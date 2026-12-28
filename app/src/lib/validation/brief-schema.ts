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

export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;
export type AIModelOutput = z.infer<typeof AIModelOutputSchema>;
