import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeInDemoMode, detectConflictsInText } from "../ai/demo-analyzer.ts";
import { mapModelOutputToScopeBrief } from "../ai/prompt.ts";

describe("Conflict & Constraint Analysis", () => {
  it("detects direct conflicting requirements as contradictions", () => {
    const conflicts = detectConflictsInText(
      "We must not use third-party services, but we need Stripe billing."
    );
    assert.ok(conflicts.some((c) => c.classification === "contradiction"));
  });

  it("classifies third-party preference as tradeoff and detects timeline and budget tradeoffs in e-commerce request", () => {
    const conflicts = detectConflictsInText(
      "Build a custom e-commerce platform with inventory, checkout, and Stripe payments in two weeks on a very limited budget. We prefer not to use third-party services."
    );
    assert.ok(conflicts.some((c) => c.title.includes("Timeline")));
    assert.ok(conflicts.some((c) => c.title.includes("Budget")));
    const thirdParty = conflicts.find((c) => c.title.includes("Third-Party"));
    assert.equal(thirdParty?.classification, "tradeoff");
  });

  it("detects short timeline vs multi-feature scope as a potential tradeoff", () => {
    const conflicts = detectConflictsInText(
      "Build a client portal with billing, dashboard, and AI chatbot ASAP."
    );
    assert.ok(conflicts.some((c) => c.classification === "tradeoff"));
  });

  it("returns empty conflicts for clean no-conflict requests", () => {
    const brief = analyzeInDemoMode(
      "Build a simple static brochure page with our address and phone number."
    );
    assert.deepEqual(brief.conflicts, []);
  });

  it("detects high scalability without infrastructure targets as an unresolved constraint", () => {
    const conflicts = detectConflictsInText(
      "Build an enterprise scalable platform for our team."
    );
    assert.ok(
      conflicts.some((c) => c.classification === "unresolved_constraint")
    );
  });

  it("preserves verified evidence quotes and strips fabricated quotes in mapModelOutputToScopeBrief", () => {
    const original = "Avoid third-party tools, but integrate Stripe.";
    const brief = mapModelOutputToScopeBrief(original, {
      summary: "Summary",
      confirmedRequirements: [
        { text: "Integrate Stripe", evidenceQuote: "integrate Stripe" },
      ],
      unclearRequirements: [],
      missingDecisions: [],
      conflicts: [
        {
          title: "Third-party contradiction",
          classification: "contradiction",
          statementA: "Avoid third-party tools",
          statementB: "Integrate Stripe",
          evidenceQuoteA: "Avoid third-party tools",
          evidenceQuoteB: "fabricated quote not in source",
          explanation: "Stripe is a third-party service.",
          clarificationQuestion: "Is Stripe an exception?",
        },
      ],
      deliverables: ["MVP"],
      clientQuestions: ["Confirm Stripe?"],
    });

    assert.equal(brief.conflicts?.[0].evidenceQuoteA, "Avoid third-party tools");
    assert.equal(brief.conflicts?.[0].evidenceQuoteB, null);
  });
});
