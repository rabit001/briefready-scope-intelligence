import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { updateEvidenceItemText } from "../brief/evidence-editing.ts";

describe("updateEvidenceItemText", () => {
  it("invalidates evidence when a requirement is edited", () => {
    const updated = updateEvidenceItemText(
      {
        id: "req-1",
        text: "User login",
        evidenceQuote: "Customers can sign in",
        evidenceVerified: true,
      },
      "User login with social providers"
    );

    assert.equal(updated.text, "User login with social providers");
    assert.equal(updated.evidenceQuote, null);
    assert.equal(updated.evidenceVerified, false);
  });

  it("preserves evidence when the text is unchanged", () => {
    const original = {
      id: "req-1",
      text: "User login",
      evidenceQuote: "Customers can sign in",
      evidenceVerified: true,
    };

    assert.equal(updateEvidenceItemText(original, original.text), original);
  });
});
