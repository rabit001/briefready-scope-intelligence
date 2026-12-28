import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeInDemoMode } from "../ai/demo-analyzer.ts";
import {
  sanitizeEvidenceItem,
  verifyEvidenceQuote,
} from "../ai/evidence-validator.ts";
import { mapModelOutputToScopeBrief } from "../ai/prompt.ts";

describe("evidence-validator", () => {
  it("verifies exact quotation matches", () => {
    const source = "We need a client portal with Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, "client portal with Stripe billing"),
      true
    );
  });

  it("verifies repeated phrases in the source text", () => {
    const source =
      "Users need fast search. Admins also need fast search for logs.";
    assert.equal(verifyEvidenceQuote(source, "fast search"), true);
  });

  it("verifies quotes after whitespace normalization", () => {
    const source = "We need a   client\n  portal with   Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, "client portal with Stripe billing"),
      true
    );
  });

  it("verifies quotes with minor punctuation or smart-quote differences", () => {
    const source = "We need a “modern” portal, with Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, '"modern" portal,'),
      true
    );
  });

  it("rejects empty or whitespace-only quotations", () => {
    const source = "We need a client portal with Stripe billing.";
    assert.equal(verifyEvidenceQuote(source, ""), false);
    assert.equal(verifyEvidenceQuote(source, "   "), false);
    assert.equal(verifyEvidenceQuote(source, null), false);
  });

  it("rejects fabricated quotations not present in the original request", () => {
    const source = "We need a client portal with Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, "must support Kubernetes multi-region"),
      false
    );
  });

  it("rejects quotes when provided evidence offsets are incorrect", () => {
    const source = "We need a client portal with Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, "client portal", {
        startOffset: 0,
        endOffset: 5,
      }),
      false
    );
    assert.equal(
      verifyEvidenceQuote(source, "client portal", {
        startOffset: -1,
        endOffset: 10,
      }),
      false
    );
  });

  it("marks unverified items and strips fabricated quotes in sanitizeEvidenceItem", () => {
    const source = "Build a booking app for local fitness studios.";
    const item = sanitizeEvidenceItem(source, {
      id: "conf-1",
      text: "Supports Apple Watch sync",
      evidenceQuote: "must sync with Apple Watch",
    });

    assert.equal(item.evidenceVerified, false);
    assert.equal(item.evidenceQuote, null);
  });

  it("ensures missing decisions never contain quotations", () => {
    const brief = analyzeInDemoMode(
      "Build a booking app for local fitness studios."
    );
    assert.ok(brief.missingDecisions.length > 0);
    for (const missing of brief.missingDecisions) {
      assert.equal("evidenceQuote" in missing, false);
    }
  });

  it("demotes AI confirmed requirements with fabricated quotes into unclearRequirements", () => {
    const brief = mapModelOutputToScopeBrief(
      "Build a booking app for local fitness studios.",
      {
        summary: "Booking app.",
        confirmedRequirements: [
          {
            text: "Booking app for fitness studios",
            evidenceQuote: "booking app for local fitness studios",
          },
          {
            text: "Supports Apple Pay",
            evidenceQuote: "must support Apple Pay",
          },
        ],
        unclearRequirements: [],
        missingDecisions: [],
        deliverables: ["MVP"],
        clientQuestions: ["Timeline?"],
      }
    );

    assert.equal(brief.confirmedRequirements.length, 1);
    assert.equal(
      brief.confirmedRequirements[0].text,
      "Booking app for fitness studios"
    );
    assert.equal(brief.unclearRequirements.length, 1);
    assert.equal(brief.unclearRequirements[0].text, "Supports Apple Pay");
    assert.equal(brief.unclearRequirements[0].evidenceVerified, false);
    assert.equal(brief.unclearRequirements[0].evidenceQuote, null);
  });
});
