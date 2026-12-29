import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { analyzeInDemoMode } from "../ai/demo-analyzer.ts";
import {
  simulateChangeInDemoMode,
  simulateScopeChange,
} from "../ai/simulate-change.ts";
import { BriefDraftSchema } from "../validation/brief-schema.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("Scope Change Simulator", () => {
  it("simulates a proposed change in demo mode without marking it confirmed", () => {
    const brief = analyzeInDemoMode(
      "Build a modern website for our bakery with product listings."
    );
    const impact = simulateChangeInDemoMode(
      "Add real-time order tracking",
      brief
    );

    assert.equal(impact.decision, "pending");
    assert.ok(impact.newOrModifiedRequirements[0].includes("[Proposed]"));
    assert.ok(impact.downstreamDependencies.length >= 2);
    assert.ok(impact.newUnansweredDecisions.length >= 1);
    assert.ok(impact.clarificationQuestions.length >= 1);
  });

  it("validates AI simulation output when GROQ_API_KEY is configured", async () => {
    const brief = analyzeInDemoMode(
      "Build a modern website for our bakery with product listings."
    );
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "Adding real-time tracking expands backend scope.",
                  newOrModifiedRequirements: [
                    "Proposed: Real-time order status updates",
                  ],
                  affectedExistingRequirements: ["Product listings"],
                  affectedDeliverables: ["Bakery website MVP"],
                  downstreamDependencies: ["Possible impact: WebSocket/SSE API"],
                  newUnansweredDecisions: [
                    {
                      text: "Delivery status provider",
                      impact: 4,
                      dependency: 4,
                      rationale: "Blocks tracking API design.",
                    },
                  ],
                  potentialRisks: ["Increased backend complexity"],
                  clarificationQuestions: ["Who updates order status?"],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      )) as typeof fetch;

    const result = await simulateScopeChange(
      "Add real-time order tracking",
      brief,
      { GROQ_API_KEY: "gsk_test_1234567890" } as unknown as NodeJS.ProcessEnv
    );

    assert.equal(result.mode, "ai");
    assert.equal(result.provider, "groq");
    assert.equal(result.impact.decision, "pending");
  });

  it("persists and validates scopeChanges in BriefDraftSchema and rejects invalid decisions", () => {
    const brief = analyzeInDemoMode(
      "Build a modern website for our bakery with product listings."
    );
    const impact = simulateChangeInDemoMode(
      "Add real-time order tracking",
      brief
    );
    const acceptedImpact = { ...impact, decision: "accepted" as const };

    const validDraft = {
      projectRequest: brief.originalRequest,
      brief: {
        ...brief,
        scopeChanges: [acceptedImpact],
      },
      mode: "demo" as const,
      provider: "demo",
      model: "deterministic-demo",
      updatedAt: "2026-12-28T00:00:00.000Z",
    };

    const validResult = BriefDraftSchema.safeParse(validDraft);
    assert.equal(validResult.success, true);

    const invalidDraft = {
      ...validDraft,
      brief: {
        ...brief,
        scopeChanges: [{ ...impact, decision: "invalid-status" }],
      },
    };
    const invalidResult = BriefDraftSchema.safeParse(invalidDraft);
    assert.equal(invalidResult.success, false);
  });

  it("maintains multiple sequential simulations and isolates decision updates", () => {
    const brief = analyzeInDemoMode(
      "Build a modern website for our bakery with product listings."
    );
    const sim1 = {
      ...simulateChangeInDemoMode("Add real-time order tracking", brief),
      id: "sim-1",
      decision: "accepted" as const,
    };
    const sim2 = {
      ...simulateChangeInDemoMode("Add loyalty points program", brief),
      id: "sim-2",
      decision: "review" as const,
    };
    const sim3 = {
      ...simulateChangeInDemoMode("Add cryptocurrency checkout", brief),
      id: "sim-3",
      decision: "rejected" as const,
    };

    const history = [sim1, sim2, sim3];
    const updatedHistory = history.map((item) =>
      item.id === "sim-2" ? { ...item, decision: "accepted" as const } : item
    );

    assert.equal(updatedHistory[0].decision, "accepted");
    assert.equal(updatedHistory[1].decision, "accepted");
    assert.equal(updatedHistory[2].decision, "rejected");

    const parsed = BriefDraftSchema.safeParse({
      projectRequest: brief.originalRequest,
      brief: { ...brief, scopeChanges: updatedHistory },
      mode: "demo",
      provider: "demo",
      model: "deterministic-demo",
      updatedAt: "2026-12-28T00:00:00.000Z",
    });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data?.brief?.scopeChanges?.length, 3);
  });
});
