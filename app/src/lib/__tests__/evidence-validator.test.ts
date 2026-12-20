import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  sanitizeEvidenceItem,
  verifyEvidenceQuote,
} from "../ai/evidence-validator.ts";

describe("evidence-validator", () => {
  it("verifies exact and whitespace-normalized substrings", () => {
    const source = "We need a client   portal with Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, "client portal with Stripe billing"),
      true
    );
  });

  it("rejects fabricated quotations not present in the original request", () => {
    const source = "We need a client portal with Stripe billing.";
    assert.equal(
      verifyEvidenceQuote(source, "must support Kubernetes multi-region"),
      false
    );
  });

  it("strips fabricated quotes in sanitizeEvidenceItem", () => {
    const source = "Build a booking app for local fitness studios.";
    const item = sanitizeEvidenceItem(source, {
      id: "conf-1",
      text: "Supports Apple Watch sync",
      evidenceQuote: "must sync with Apple Watch",
    });

    assert.equal(item.evidenceVerified, false);
    assert.equal(item.evidenceQuote, null);
  });
});
