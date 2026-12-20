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
  confirmedRequirements: NonEmptyStringArraySchema.min(1),
  unclearRequirements: NonEmptyStringArraySchema,
  missingDecisions: NonEmptyStringArraySchema,
  deliverables: NonEmptyStringArraySchema.min(1),
  clientQuestions: NonEmptyStringArraySchema.min(1),
});

export const DeliverableItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  completed: z.boolean(),
});

export const ScopeBriefSchema = z.object({
  originalRequest: z.string().min(1),
  summary: z.string(),
  confirmedRequirements: z.array(z.string()),
  unclearRequirements: z.array(z.string()),
  missingDecisions: z.array(z.string()),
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
