import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateScopeCompleteness,
  getScopeCompletenessLabel,
} from "../brief/scope-completeness.ts";

describe("scope completeness", () => {
  it("counts only confirmed items with verified, non-empty evidence", () => {
    const result = calculateScopeCompleteness({
      confirmedRequirements: [
        { id: "1", text: "Login", evidenceVerified: true, evidenceQuote: "Users can log in" },
        { id: "2", text: "Reports", evidenceVerified: false, evidenceQuote: "Reports" },
        { id: "3", text: "Export", evidenceVerified: true, evidenceQuote: "   " },
      ],
      unclearRequirements: [{ id: "4", text: "Fast" }],
      missingDecisions: [{ id: "5", text: "Hosting", impact: 3, dependency: 2 }],
    });

    assert.equal(result.verifiedConfirmed, 1);
    assert.equal(result.unverifiedConfirmed, 2);
    assert.equal(result.total, 5);
    assert.equal(result.score, 20);
  });

  it("returns zero when there are no tracked items", () => {
    const result = calculateScopeCompleteness({
      confirmedRequirements: [],
      unclearRequirements: [],
      missingDecisions: [],
    });
    assert.equal(result.score, 0);
    assert.equal(result.total, 0);
  });

  it("returns 100 only when every tracked item is verified confirmed", () => {
    const result = calculateScopeCompleteness({
      confirmedRequirements: [
        { id: "1", text: "Login", evidenceVerified: true, evidenceQuote: "Login required" },
      ],
      unclearRequirements: [],
      missingDecisions: [],
    });
    assert.equal(result.score, 100);
  });

  it("labels the score consistently", () => {
    assert.equal(getScopeCompletenessLabel(80), "Strong evidence coverage");
    assert.equal(getScopeCompletenessLabel(50), "Partially defined");
    assert.equal(getScopeCompletenessLabel(20), "Needs clarification");
  });
});
