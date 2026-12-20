import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { analyzeInDemoMode } from "../ai/demo-analyzer.ts";
import { analyzeScopeRequest, resolveProviderConfig } from "../ai/provider.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("analyzeInDemoMode", () => {
  it("quotes the original request verbatim and detects vague terms and missing decisions", () => {
    const request =
      "We need a modern, fast AI-powered client portal like Linear ASAP.";
    const brief = analyzeInDemoMode(request);

    assert.equal(brief.originalRequest, request);
    assert.ok(brief.confirmedRequirements.length >= 1);
    assert.ok(brief.unclearRequirements.length >= 1);
    assert.ok(brief.missingDecisions.length >= 1);
    assert.ok(brief.deliverables.length >= 2);
    assert.ok(brief.clientQuestions.length >= 1);
  });

  it("still flags missing budget and hosting when explicitly stated as undecided", () => {
    const brief = analyzeInDemoMode(
      "Build a booking app. Budget and hosting aren't decided yet."
    );
    const joined = brief.missingDecisions.join(" ").toLowerCase();
    assert.match(joined, /budget/);
    assert.match(joined, /hosting/);
  });
});

describe("resolveProviderConfig", () => {
  it("returns null when no API keys are configured", () => {
    const config = resolveProviderConfig({} as NodeJS.ProcessEnv);
    assert.equal(config, null);
  });

  it("selects preferred provider when matching API key is present", () => {
    const config = resolveProviderConfig({
      BRIEFREADY_AI_PROVIDER: "anthropic",
      OPENAI_API_KEY: "sk-test-openai",
      ANTHROPIC_API_KEY: "sk-test-anthropic",
    } as unknown as NodeJS.ProcessEnv);

    assert.deepEqual(config, {
      provider: "anthropic",
      apiKey: "sk-test-anthropic",
      model: "claude-3-5-haiku-latest",
    });
  });

  it("returns null when preferred provider key is missing instead of falling back", () => {
    const config = resolveProviderConfig({
      BRIEFREADY_AI_PROVIDER: "anthropic",
      OPENAI_API_KEY: "sk-test-openai",
    } as unknown as NodeJS.ProcessEnv);

    assert.equal(config, null);
  });
});

describe("analyzeScopeRequest", () => {
  it("returns deterministic demo mode when no API key is configured", async () => {
    const result = await analyzeScopeRequest(
      "Build an invoicing dashboard for our agency clients with PDF export.",
      {} as NodeJS.ProcessEnv
    );

    assert.equal(result.mode, "demo");
    assert.equal(result.provider, "deterministic-demo");
    assert.ok(result.notice?.includes("Demo mode"));
    assert.equal(
      result.brief.originalRequest,
      "Build an invoicing dashboard for our agency clients with PDF export."
    );
  });

  it("calls OpenAI and validates structured JSON when OPENAI_API_KEY is set", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "Agency invoicing portal.",
                  confirmedRequirements: ["Invoicing dashboard", "PDF export"],
                  unclearRequirements: ["Branding guidelines"],
                  missingDecisions: ["Auth method"],
                  deliverables: ["Dashboard UI", "PDF generator"],
                  clientQuestions: ["Do clients need self-serve login?"],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    const result = await analyzeScopeRequest(
      "Build an invoicing dashboard for our agency clients with PDF export.",
      { OPENAI_API_KEY: "sk-fake-key" } as unknown as NodeJS.ProcessEnv
    );

    assert.equal(result.mode, "ai");
    assert.equal(result.provider, "openai");
    assert.deepEqual(result.brief.confirmedRequirements, [
      "Invoicing dashboard",
      "PDF export",
    ]);
  });

  it("throws when AI provider returns invalid schema", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ summary: "Missing fields" }) } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () =>
        analyzeScopeRequest(
          "Build an invoicing dashboard for our agency clients with PDF export.",
          { OPENAI_API_KEY: "sk-fake-key" } as unknown as NodeJS.ProcessEnv
        ),
      /failed structured schema validation/
    );
  });
});
