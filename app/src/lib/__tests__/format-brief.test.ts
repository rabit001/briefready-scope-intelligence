import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatBriefAsMarkdown } from "../brief/format-brief.ts";

describe("formatBriefAsMarkdown", () => {
  it("formats all brief sections including quoted request and checkboxes", () => {
    const md = formatBriefAsMarkdown(
      {
        originalRequest: "Line 1\nLine 2",
        summary: "Short summary",
        confirmedRequirements: ["Auth via email"],
        unclearRequirements: ["'Fast' performance target"],
        missingDecisions: ["Cloud host"],
        deliverables: [
          { id: "1", title: "Spec doc", completed: true },
          { id: "2", title: "MVP app", completed: false },
        ],
        clientQuestions: ["Who is the primary admin?"],
      },
      "demo"
    );

    assert.match(md, /# Project Scope Brief \(Deterministic Demo Mode\)/);
    assert.match(md, /> Line 1\n> Line 2/);
    assert.match(md, /- \[x\] Spec doc/);
    assert.match(md, /- \[ \] MVP app/);
    assert.match(md, /1\. Who is the primary admin\?/);
  });
});
