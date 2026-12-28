import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { analyzeInDemoMode } from "../ai/demo-analyzer.ts";
import {
  analyzeScopeRequest,
  buildGeminiRequest,
  fetchWithTransientRetry,
  parseRetryAfterMs,
  readSafeProviderError,
  resolveProviderConfig,
} from "../ai/provider.ts";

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
    assert.equal(brief.targetTimeline, "To be confirmed");
    assert.equal(brief.targetBudget, "To be confirmed");
    assert.ok(brief.confirmedRequirements.length >= 1);
    assert.ok(brief.unclearRequirements.length >= 1);
    assert.ok(brief.missingDecisions.length >= 1);
    assert.ok(brief.missingDecisions[0].impact >= 1);
    assert.ok(brief.missingDecisions[0].dependency >= 1);
    assert.ok(
      typeof brief.missingDecisions[0].rationale === "string" &&
        brief.missingDecisions[0].rationale.length > 0
    );
    assert.ok(brief.scopeRipples.length >= 1);
    assert.ok(brief.deliverables.length >= 2);
    assert.ok(brief.clientQuestions.length >= 1);
  });

  it("still flags missing budget and hosting when explicitly stated as undecided", () => {
    const brief = analyzeInDemoMode(
      "Build a booking app. Budget and hosting aren't decided yet."
    );
    const joined = brief.missingDecisions
      .map((d) => d.text)
      .join(" ")
      .toLowerCase();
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
                  confirmedRequirements: [
                    {
                      text: "Invoicing dashboard",
                      evidenceQuote: "invoicing dashboard",
                    },
                    { text: "PDF export", evidenceQuote: "PDF export" },
                  ],
                  unclearRequirements: [
                    {
                      text: "Branding guidelines",
                      evidenceQuote: "agency clients",
                    },
                  ],
                  missingDecisions: [
                    { text: "Auth method", impact: 5, dependency: 4 },
                  ],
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
    assert.deepEqual(
      result.brief.confirmedRequirements.map((r) => r.text),
      ["Invoicing dashboard", "PDF export"]
    );
    assert.equal(result.brief.confirmedRequirements[0].evidenceVerified, true);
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

  it("constructs Gemini v1beta request URL and headers without exposing key in URL", () => {
    const { url, init } = buildGeminiRequest(
      {
        provider: "gemini",
        apiKey: "secret-gemini-key",
        model: "gemini-2.5-flash",
      },
      "Build a bakery website."
    );

    assert.equal(
      url,
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
    );
    assert.equal(url.includes("secret-gemini-key"), false);
    assert.equal(
      (init.headers as Record<string, string>)["x-goog-api-key"],
      "secret-gemini-key"
    );
  });

  it("throws sanitized 404 error from Gemini without falling back to Demo Mode", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          error: { message: "models/gemini-unknown is not found for API version v1beta" },
        }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () =>
        analyzeScopeRequest("Build a modern website for our bakery.", {
          BRIEFREADY_AI_PROVIDER: "gemini",
          GEMINI_API_KEY: "secret-gemini-key",
          GEMINI_MODEL: "gemini-unknown",
        } as unknown as NodeJS.ProcessEnv),
      /Gemini request failed with status 404: models\/gemini-unknown is not found/
    );
  });

  it("parses and validates a successful Gemini response", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      summary: "Bakery website scope.",
                      confirmedRequirements: [
                        {
                          text: "Show bakery products",
                          evidenceQuote: "see our products",
                        },
                      ],
                      unclearRequirements: [
                        {
                          text: "Modern design is subjective",
                          evidenceQuote: "modern website",
                        },
                      ],
                      missingDecisions: [
                        { text: "Hosting", impact: 3, dependency: 4 },
                      ],
                      deliverables: ["Bakery website MVP"],
                      clientQuestions: ["Do you have product photos?"],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    const result = await analyzeScopeRequest(
      "Build a modern website for our bakery. Customers should be able to see our products.",
      {
        BRIEFREADY_AI_PROVIDER: "gemini",
        GEMINI_API_KEY: "secret-gemini-key",
        GEMINI_MODEL: "gemini-2.5-flash",
      } as unknown as NodeJS.ProcessEnv
    );

    assert.equal(result.mode, "ai");
    assert.equal(result.provider, "gemini");
    assert.equal(result.model, "gemini-2.5-flash");
    assert.equal(result.brief.confirmedRequirements[0].evidenceVerified, true);
  });

  it("retries transient 503 and succeeds on subsequent attempt", async () => {
    let calls = 0;
    const delays: number[] = [];
    globalThis.fetch = (async () => {
      calls++;
      if (calls === 1) {
        return new Response(
          JSON.stringify({
            error: { message: "This model is currently experiencing high demand." },
          }),
          {
            status: 503,
            headers: { "Content-Type": "application/json", "Retry-After": "1" },
          }
        );
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const res = await fetchWithTransientRetry(
      "https://example.com",
      () => ({ method: "POST" }),
      async (ms) => {
        delays.push(ms);
      }
    );

    assert.equal(calls, 2);
    assert.equal(res.status, 200);
    assert.deepEqual(delays, [1000]);
  });

  it("stops after 2 retries on persistent 503 and does not retry permanent 404", async () => {
    let transientCalls = 0;
    globalThis.fetch = (async () => {
      transientCalls++;
      return new Response(
        JSON.stringify({ error: { message: "High demand" } }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    const exhaustedRes = await fetchWithTransientRetry(
      "https://example.com",
      () => ({ method: "POST" }),
      async () => {}
    );
    assert.equal(transientCalls, 3);
    assert.equal(exhaustedRes.status, 503);

    let permanentCalls = 0;
    globalThis.fetch = (async () => {
      permanentCalls++;
      return new Response(JSON.stringify({ error: { message: "Not found" } }), {
        status: 404,
      });
    }) as typeof fetch;

    const permRes = await fetchWithTransientRetry(
      "https://example.com",
      () => ({ method: "POST" }),
      async () => {}
    );
    assert.equal(permanentCalls, 1);
    assert.equal(permRes.status, 404);
    assert.equal(parseRetryAfterMs("3"), 3000);
  });

  it("readSafeProviderError handles short, word-boundary, no-space, empty, and sensitive messages", async () => {
    const shortRes = new Response(
      JSON.stringify({ error: { message: "Short error." } }),
      { status: 400 }
    );
    assert.equal(await readSafeProviderError(shortRes), "Short error.");

    const longWords =
      "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to the documentation page and review your current usage limits carefully before retrying.";
    const wordRes = new Response(
      JSON.stringify({ error: { message: longWords } }),
      { status: 429 }
    );
    const wordOut = await readSafeProviderError(wordRes);
    assert.ok(wordOut.endsWith("..."));
    assert.ok(wordOut.length <= 203);
    assert.equal(wordOut.endsWith(" ..."), false);

    const noSpace = "x".repeat(250);
    const noSpaceRes = new Response(
      JSON.stringify({ error: { message: noSpace } }),
      { status: 500 }
    );
    assert.equal(
      await readSafeProviderError(noSpaceRes),
      `${"x".repeat(200)}...`
    );

    const emptyRes = new Response(
      JSON.stringify({ error: { message: "   " } }),
      { status: 500 }
    );
    assert.equal(await readSafeProviderError(emptyRes), "");

    const secretRes = new Response(
      JSON.stringify({
        error: { message: "Invalid key AIzaSyFakeKey1234567890 provided." },
      }),
      { status: 401 }
    );
    assert.equal(
      await readSafeProviderError(secretRes),
      "Invalid key [REDACTED_KEY] provided."
    );
  });

  it("selects Groq as primary provider when GROQ_API_KEY and GEMINI_API_KEY are both set", () => {
    const config = resolveProviderConfig({
      GROQ_API_KEY: "gsk_test_key",
      GEMINI_API_KEY: "AIza_test_key",
    } as unknown as NodeJS.ProcessEnv);

    assert.deepEqual(config, {
      provider: "groq",
      apiKey: "gsk_test_key",
      model: "llama-3.3-70b-versatile",
    });
  });

  it("parses and validates a successful Groq response", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "Bakery website scope.",
                  confirmedRequirements: [
                    {
                      text: "Display bakery products",
                      evidenceQuote: "see our products",
                    },
                  ],
                  unclearRequirements: [
                    {
                      text: "Modern design is subjective",
                      evidenceQuote: "modern website",
                    },
                  ],
                  missingDecisions: [
                    { text: "Hosting", impact: 3, dependency: 4 },
                  ],
                  deliverables: ["Bakery website MVP"],
                  clientQuestions: ["Do you have product photos?"],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    const result = await analyzeScopeRequest(
      "Build a modern website for our bakery. Customers should be able to see our products.",
      {
        GROQ_API_KEY: "gsk_test_key_1234567890",
      } as unknown as NodeJS.ProcessEnv
    );

    assert.equal(result.mode, "ai");
    assert.equal(result.provider, "groq");
    assert.equal(result.model, "llama-3.3-70b-versatile");
    assert.equal(result.brief.confirmedRequirements[0].evidenceVerified, true);
  });

  it("throws sanitized 401 error from Groq without falling back to Demo Mode", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          error: { message: "Invalid API Key gsk_secret_1234567890" },
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () =>
        analyzeScopeRequest("Build a modern website for our bakery.", {
          GROQ_API_KEY: "gsk_secret_1234567890",
        } as unknown as NodeJS.ProcessEnv),
      /Groq request failed with status 401: Invalid API Key \[REDACTED_KEY\]/
    );
  });

  it("falls back to Gemini on Groq 429, timeout, or malformed JSON when GEMINI_API_KEY is set", async () => {
    const geminiPayload = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  summary: "Bakery website scope.",
                  confirmedRequirements: [
                    { text: "Show products", evidenceQuote: "see our products" },
                  ],
                  unclearRequirements: [],
                  missingDecisions: [
                    { text: "Hosting", impact: 3, dependency: 4 },
                  ],
                  deliverables: ["MVP"],
                  clientQuestions: ["Timeline?"],
                }),
              },
            ],
          },
        },
      ],
    };

    // 1. Groq 429 (3 attempts) -> Gemini 200
    let callUrls: string[] = [];
    globalThis.fetch = (async (url: string | URL | Request) => {
      const u = String(url);
      callUrls.push(u);
      if (u.includes("api.groq.com")) {
        return new Response(
          JSON.stringify({ error: { message: "Rate limit" } }),
          { status: 429, headers: { "Retry-After": "0" } }
        );
      }
      return new Response(JSON.stringify(geminiPayload), { status: 200 });
    }) as typeof fetch;

    const r1 = await analyzeScopeRequest(
      "Build a modern website for our bakery. Customers should be able to see our products.",
      {
        GROQ_API_KEY: "gsk_test_1234567890",
        GEMINI_API_KEY: "AIza_test_1234567890",
        GEMINI_MODEL: "gemini-3.5-flash",
      } as unknown as NodeJS.ProcessEnv
    );
    assert.equal(r1.provider, "gemini");
    assert.equal(r1.model, "gemini-3.5-flash");
    assert.ok(callUrls.some((u) => u.includes("generativelanguage.googleapis.com")));

    // 2. Groq timeout -> Gemini 200
    globalThis.fetch = (async (url: string | URL | Request) => {
      if (String(url).includes("api.groq.com")) {
        throw new DOMException("Timed out", "TimeoutError");
      }
      return new Response(JSON.stringify(geminiPayload), { status: 200 });
    }) as typeof fetch;

    const r2 = await analyzeScopeRequest(
      "Build a modern website for our bakery. Customers should be able to see our products.",
      {
        GROQ_API_KEY: "gsk_test_1234567890",
        GEMINI_API_KEY: "AIza_test_1234567890",
      } as unknown as NodeJS.ProcessEnv
    );
    assert.equal(r2.provider, "gemini");

    // 3. Groq malformed JSON -> Gemini 200
    globalThis.fetch = (async (url: string | URL | Request) => {
      if (String(url).includes("api.groq.com")) {
        return new Response(
          JSON.stringify({ choices: [{ message: { content: "{bad json" } }] }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify(geminiPayload), { status: 200 });
    }) as typeof fetch;

    const r3 = await analyzeScopeRequest(
      "Build a modern website for our bakery. Customers should be able to see our products.",
      {
        GROQ_API_KEY: "gsk_test_1234567890",
        GEMINI_API_KEY: "AIza_test_1234567890",
      } as unknown as NodeJS.ProcessEnv
    );
    assert.equal(r3.provider, "gemini");

    // 4. Groq 401 does NOT fallback to Gemini
    callUrls = [];
    globalThis.fetch = (async (url: string | URL | Request) => {
      callUrls.push(String(url));
      return new Response(
        JSON.stringify({ error: { message: "Unauthorized" } }),
        { status: 401 }
      );
    }) as typeof fetch;

    await assert.rejects(
      () =>
        analyzeScopeRequest("Build a modern website for our bakery.", {
          GROQ_API_KEY: "gsk_test_1234567890",
          GEMINI_API_KEY: "AIza_test_1234567890",
        } as unknown as NodeJS.ProcessEnv),
      /Groq request failed with status 401/
    );
    assert.equal(
      callUrls.some((u) => u.includes("generativelanguage.googleapis.com")),
      false
    );

    // 5. Both providers failing throws combined safe error
    globalThis.fetch = (async (url: string | URL | Request) => {
      if (String(url).includes("api.groq.com")) {
        return new Response(
          JSON.stringify({ error: { message: "Groq down" } }),
          { status: 404 }
        );
      }
      return new Response(
        JSON.stringify({ error: { message: "Gemini down" } }),
        { status: 404 }
      );
    }) as typeof fetch;

    await assert.rejects(
      () =>
        analyzeScopeRequest("Build a modern website for our bakery.", {
          GROQ_API_KEY: "gsk_test_1234567890",
          GEMINI_API_KEY: "AIza_test_1234567890",
        } as unknown as NodeJS.ProcessEnv),
      /Groq failed .* and Gemini fallback failed/
    );
  });
});
