import type { AnalyzeResponse } from "../../types/brief.ts";
import { AIModelOutputSchema } from "../validation/brief-schema.ts";
import { analyzeInDemoMode } from "./demo-analyzer.ts";
import {
  buildScopeUserPrompt,
  mapModelOutputToScopeBrief,
  SCOPE_SYSTEM_PROMPT,
} from "./prompt.ts";

export type SupportedProvider = "groq" | "openai" | "anthropic" | "gemini";

interface ProviderConfig {
  provider: SupportedProvider;
  apiKey: string;
  model: string;
}

const DEFAULT_TIMEOUT_MS = 40000;
const MAX_TRANSIENT_RETRIES = 2;
const TRANSIENT_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

export function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 10000);
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    const delta = dateMs - Date.now();
    return delta > 0 ? Math.min(delta, 10000) : 0;
  }
  return null;
}

function computeBackoffMs(attempt: number, retryAfterMs: number | null): number {
  if (retryAfterMs !== null) {
    return retryAfterMs;
  }
  const baseMs = 400 * 2 ** attempt;
  const jitterMs = Math.floor(Math.random() * 150);
  return baseMs + jitterMs;
}

export async function fetchWithTransientRetry(
  url: string,
  initFactory: () => RequestInit,
  sleep: (ms: number) => Promise<void> = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms))
): Promise<Response> {
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
    const attemptStart = Date.now();
    let res: Response;
    try {
      res = await fetch(url, initFactory());
    } catch (err) {
      const elapsedMs = Date.now() - attemptStart;
      if (
        err instanceof DOMException &&
        (err.name === "TimeoutError" || err.name === "AbortError")
      ) {
        console.warn(
          `[briefready] provider_timeout attempt=${attempt + 1} elapsedMs=${elapsedMs}`
        );
        throw new Error(
          `The AI provider timed out after ${
            DEFAULT_TIMEOUT_MS / 1000
          }s. Please try again.`
        );
      }
      throw err;
    }
    const elapsedMs = Date.now() - attemptStart;
    console.info(
      `[briefready] provider_response attempt=${attempt + 1} status=${res.status} elapsedMs=${elapsedMs}`
    );
    if (res.ok || !TRANSIENT_STATUS_CODES.has(res.status)) {
      return res;
    }
    lastResponse = res;
    if (attempt < MAX_TRANSIENT_RETRIES) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
      await sleep(computeBackoffMs(attempt, retryAfterMs));
    }
  }

  return lastResponse!;
}

export function resolveProviderConfig(
  env: NodeJS.ProcessEnv = process.env
): ProviderConfig | null {
  const preferred = env.BRIEFREADY_AI_PROVIDER?.trim().toLowerCase();

  if (preferred === "groq") {
    return env.GROQ_API_KEY?.trim()
      ? {
          provider: "groq",
          apiKey: env.GROQ_API_KEY.trim(),
          model: env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile",
        }
      : null;
  }
  if (preferred === "openai") {
    return env.OPENAI_API_KEY?.trim()
      ? {
          provider: "openai",
          apiKey: env.OPENAI_API_KEY.trim(),
          model: env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        }
      : null;
  }
  if (preferred === "anthropic") {
    return env.ANTHROPIC_API_KEY?.trim()
      ? {
          provider: "anthropic",
          apiKey: env.ANTHROPIC_API_KEY.trim(),
          model: env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
        }
      : null;
  }
  if (preferred === "gemini") {
    return env.GEMINI_API_KEY?.trim()
      ? {
          provider: "gemini",
          apiKey: env.GEMINI_API_KEY.trim(),
          model: env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
        }
      : null;
  }

  if (env.GROQ_API_KEY?.trim()) {
    return {
      provider: "groq",
      apiKey: env.GROQ_API_KEY.trim(),
      model: env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile",
    };
  }
  if (env.OPENAI_API_KEY?.trim()) {
    return {
      provider: "openai",
      apiKey: env.OPENAI_API_KEY.trim(),
      model: env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    };
  }
  if (env.ANTHROPIC_API_KEY?.trim()) {
    return {
      provider: "anthropic",
      apiKey: env.ANTHROPIC_API_KEY.trim(),
      model: env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
    };
  }
  if (env.GEMINI_API_KEY?.trim()) {
    return {
      provider: "gemini",
      apiKey: env.GEMINI_API_KEY.trim(),
      model: env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
    };
  }

  return null;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function callOpenAI(
  config: ProviderConfig,
  projectRequest: string
): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SCOPE_SYSTEM_PROMPT },
        { role: "user", content: buildScopeUserPrompt(projectRequest) },
      ],
    }),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`OpenAI request failed with status ${res.status}.`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI returned an empty response.");
  }
  return content;
}

async function callAnthropic(
  config: ProviderConfig,
  projectRequest: string
): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 1800,
      temperature: 0.2,
      system: SCOPE_SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildScopeUserPrompt(projectRequest) }],
    }),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Anthropic request failed with status ${res.status}.`);
  }
  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = data.content?.find((block) => block.type === "text")?.text;
  if (!text) {
    throw new Error("Anthropic returned an empty response.");
  }
  return text;
}

export function buildGeminiRequest(
  config: ProviderConfig,
  projectRequest: string
): { url: string; init: RequestInit } {
  const model = config.model.trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  return {
    url,
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SCOPE_SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [{ text: buildScopeUserPrompt(projectRequest) }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    },
  };
}

export async function readSafeProviderError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    const raw = body?.error?.message?.trim();
    if (!raw) return "";
    const msg = raw
      .replace(/\bAIza[0-9A-Za-z_-]{10,}\b/g, "[REDACTED_KEY]")
      .replace(/\bgsk_[0-9A-Za-z_-]{10,}\b/g, "[REDACTED_KEY]")
      .replace(/\bsk-[0-9A-Za-z_-]{10,}\b/g, "[REDACTED_KEY]");
    if (msg.length <= 200) return msg;
    const cut = msg.slice(0, 200);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 120 ? cut.slice(0, lastSpace) : cut).trimEnd()}...`;
  } catch {
    // Ignore non-JSON error bodies
  }
  return "";
}

async function callGemini(
  config: ProviderConfig,
  projectRequest: string,
  sleep?: (ms: number) => Promise<void>
): Promise<string> {
  const res = await fetchWithTransientRetry(
    buildGeminiRequest(config, projectRequest).url,
    () => buildGeminiRequest(config, projectRequest).init,
    sleep
  );

  if (!res.ok) {
    const detail = await readSafeProviderError(res);
    if (TRANSIENT_STATUS_CODES.has(res.status)) {
      throw new Error(
        `Gemini is temporarily unavailable (HTTP ${res.status})${
          detail ? `: ${detail}` : "."
        } Please try again in a moment.`
      );
    }
    throw new Error(
      detail
        ? `Gemini request failed with status ${res.status}: ${detail}`
        : `Gemini request failed with status ${res.status}.`
    );
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }
  return text;
}

class ProviderAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderAuthError";
  }
}

async function callGroq(
  config: ProviderConfig,
  projectRequest: string
): Promise<string> {
  const res = await fetchWithTransientRetry(
    "https://api.groq.com/openai/v1/chat/completions",
    () => ({
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SCOPE_SYSTEM_PROMPT },
          { role: "user", content: buildScopeUserPrompt(projectRequest) },
        ],
      }),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    })
  );

  if (!res.ok) {
    const detail = await readSafeProviderError(res);
    if (res.status === 401 || res.status === 403) {
      throw new ProviderAuthError(
        detail
          ? `Groq request failed with status ${res.status}: ${detail}`
          : `Groq request failed with status ${res.status}.`
      );
    }
    if (TRANSIENT_STATUS_CODES.has(res.status)) {
      throw new Error(
        `Groq is temporarily unavailable (HTTP ${res.status})${
          detail ? `: ${detail}` : "."
        } Please try again in a moment.`
      );
    }
    throw new Error(
      detail
        ? `Groq request failed with status ${res.status}: ${detail}`
        : `Groq request failed with status ${res.status}.`
    );
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Groq returned an empty response.");
  }
  return content;
}

async function executeAndValidateProvider(
  config: ProviderConfig,
  projectRequest: string
): Promise<AnalyzeResponse> {
  let rawOutput: string;
  if (config.provider === "groq") {
    rawOutput = await callGroq(config, projectRequest);
  } else if (config.provider === "openai") {
    rawOutput = await callOpenAI(config, projectRequest);
  } else if (config.provider === "anthropic") {
    rawOutput = await callAnthropic(config, projectRequest);
  } else {
    rawOutput = await callGemini(config, projectRequest);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonText(rawOutput));
  } catch {
    throw new Error("AI provider returned malformed JSON that could not be parsed.");
  }

  const validated = AIModelOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error("AI provider response failed structured schema validation.");
  }

  return {
    brief: mapModelOutputToScopeBrief(projectRequest, validated.data),
    mode: "ai",
    provider: config.provider,
    model: config.model,
  };
}

export async function analyzeScopeRequest(
  projectRequest: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<AnalyzeResponse> {
  const config = resolveProviderConfig(env);

  if (!config) {
    const brief = analyzeInDemoMode(projectRequest);
    return {
      brief,
      mode: "demo",
      provider: "deterministic-demo",
      model: "rule-based-v1",
      notice:
        "Demo mode active: No server AI API key is configured. Results were generated deterministically without an AI model.",
    };
  }

  try {
    return await executeAndValidateProvider(config, projectRequest);
  } catch (err) {
    if (err instanceof ProviderAuthError) {
      throw err;
    }

    const geminiKey = env.GEMINI_API_KEY?.trim();
    if (config.provider === "groq" && geminiKey) {
      const geminiConfig: ProviderConfig = {
        provider: "gemini",
        apiKey: geminiKey,
        model: env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
      };
      try {
        return await executeAndValidateProvider(geminiConfig, projectRequest);
      } catch (geminiErr) {
        const groqMsg = err instanceof Error ? err.message : "Groq failed.";
        const geminiMsg =
          geminiErr instanceof Error ? geminiErr.message : "Gemini failed.";
        throw new Error(
          `Groq failed (${groqMsg}) and Gemini fallback failed (${geminiMsg}).`
        );
      }
    }

    throw err;
  }
}
