import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatBriefAsMarkdown } from "../brief/format-brief.ts";

describe("formatBriefAsMarkdown", () => {
  it("formats all brief sections including evidence quotes, priority radar, and ripples", () => {
    const md = formatBriefAsMarkdown(
      {
        originalRequest: "Line 1\nLine 2",
        summary: "Short summary",
        targetTimeline: "To be confirmed",
        targetBudget: "To be confirmed",
        confirmedRequirements: [
          {
            id: "c1",
            text: "Auth via email",
            evidenceQuote: "Line 1",
            evidenceVerified: true,
          },
        ],
        unclearRequirements: [
          {
            id: "u1",
            text: "'Fast' performance target",
            evidenceQuote: "Line 2",
            evidenceVerified: true,
          },
        ],
        missingDecisions: [
          {
            id: "m1",
            text: "Cloud host",
            impact: 4,
            dependency: 5,
            rationale: "Blocks deployment pipeline.",
          },
        ],
        scopeRipples: [
          {
            id: "r1",
            source: "Cloud host",
            targetArea: "Infrastructure",
            possibleImpact: "May require CI/CD setup.",
          },
        ],
        deliverables: [
          { id: "1", title: "Spec doc", completed: true },
          { id: "2", title: "MVP app", completed: false },
        ],
        clientQuestions: ["Who is the primary admin?"],
      },
      "demo"
    );

    assert.match(md, /# Project Scope Brief \(Deterministic Demo Mode\)/);
    assert.match(md, /\*\*Target Timeline:\*\* To be confirmed/);
    assert.match(md, /> Line 1\n> Line 2/);
    assert.match(md, /Source quote: "Line 1"/);
    assert.match(md, /\[Priority 20 = Impact 4 × Dependency 5\] Cloud host/);
    assert.match(md, /Rationale: Blocks deployment pipeline\./);
    assert.match(md, /Possible Impacts — Not Approved Requirements/);
    assert.match(md, /- \[x\] Spec doc/);
    assert.match(md, /- \[ \] MVP app/);
    assert.match(md, /1\. Who is the primary admin\?/);
  });
});
