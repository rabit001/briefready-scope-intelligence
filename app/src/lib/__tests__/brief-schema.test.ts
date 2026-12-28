import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AIModelOutputSchema,
  AnalyzeRequestSchema,
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
} from "../validation/brief-schema.ts";

describe("AnalyzeRequestSchema", () => {
  it("accepts a valid client project request and trims whitespace", () => {
    const result = AnalyzeRequestSchema.safeParse({
      projectRequest: "   Build a client portal with login and Stripe billing.   ",
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(
        result.data.projectRequest,
        "Build a client portal with login and Stripe billing."
      );
    }
  });

  it("rejects requests shorter than minimum length", () => {
    const result = AnalyzeRequestSchema.safeParse({
      projectRequest: "Too short",
    });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.match(
        result.error.issues[0].message,
        new RegExp(`${MIN_REQUEST_LENGTH}`)
      );
    }
  });

  it("rejects requests exceeding maximum length", () => {
    const result = AnalyzeRequestSchema.safeParse({
      projectRequest: "a".repeat(MAX_REQUEST_LENGTH + 1),
    });
    assert.equal(result.success, false);
  });
});

describe("AIModelOutputSchema", () => {
  it("validates structured AI model output", () => {
    const valid = AIModelOutputSchema.safeParse({
      summary: "Client wants a customer portal.",
      confirmedRequirements: [
        { text: "Customer login", evidenceQuote: "customers can log in" },
      ],
      unclearRequirements: [
        { text: "What does 'modern' mean?", evidenceQuote: "modern portal" },
      ],
      missingDecisions: [
        {
          text: "Hosting provider",
          impact: 4,
          dependency: 5,
          rationale: "Blocks CI/CD and domain setup.",
        },
      ],
      deliverables: ["MVP web app"],
      clientQuestions: ["Who are the user roles?"],
    });
    assert.equal(valid.success, true);
  });

  it("rejects empty confirmedRequirements or deliverables", () => {
    const invalid = AIModelOutputSchema.safeParse({
      summary: "Summary",
      confirmedRequirements: [],
      unclearRequirements: [],
      missingDecisions: [],
      deliverables: [],
      clientQuestions: ["Question?"],
    });
    assert.equal(invalid.success, false);
  });
});
