import type {
  AnalysisMode,
  ScopeBrief,
  ScopeChangeImpact,
} from "../../types/brief.ts";
import { AISimulateChangeOutputSchema } from "../validation/brief-schema.ts";
import { fetchWithTransientRetry, resolveProviderConfig } from "./provider.ts";

const SIMULATE_SYSTEM_PROMPT = `You are BriefReady, a senior scope analyst.
Analyse a client's PROPOSED scope change against an EXISTING project brief.

Rules:
1. Never classify the proposed change as already confirmed.
2. Never invent cost or timeline estimates.
3. Mark inferred downstream impacts as possible impacts.
4. Return ONLY valid JSON:
{
  "summary": "1-sentence impact summary",
  "newOrModifiedRequirements": ["Proposed requirement (not yet confirmed)"],
  "affectedExistingRequirements": ["Existing requirement potentially affected"],
  "affectedDeliverables": ["Existing deliverable potentially affected"],
  "downstreamDependencies": ["Possible downstream impact (e.g. Auth, API, UI)"],
  "newUnansweredDecisions": [{ "text": "...", "impact": 4, "dependency": 4, "rationale": "..." }],
  "potentialRisks": ["Potential scope or technical risk"],
  "clarificationQuestions": ["Question to clarify with the client"]
}`;

export function simulateChangeInDemoMode(
  proposedChange: string,
  brief: ScopeBrief
): ScopeChangeImpact {
  const trimmed = proposedChange.trim();
  const affectedExisting = brief.confirmedRequirements
    .slice(0, 2)
    .map((r) => `${r.text} (may require adjustment for "${trimmed}")`);
  const affectedDeliverables = brief.deliverables
    .slice(0, 2)
    .map((d) => `${d.title} (possible scope expansion)`);

  const downstreamDependencies: string[] = [
    "Possible impact: UI & user flows may need new views or controls.",
  ];
  if (/\b(real-time|live|tracking|notification|webhook|sync|api)\b/i.test(trimmed)) {
    downstreamDependencies.push(
      "Possible impact: Backend event/streaming or polling architecture may be required."
    );
  }
  if (/\b(payment|stripe|billing|auth|login|role|admin)\b/i.test(trimmed)) {
    downstreamDependencies.push(
      "Possible impact: Auth/permissions and data model boundaries may need updates."
    );
  }

  return {
    id: `change-${Date.now()}`,
    proposedChange: trimmed,
    summary: `Deterministic impact simulation for proposed change: "${trimmed}".`,
    newOrModifiedRequirements: [`[Proposed] ${trimmed}`],
    affectedExistingRequirements: affectedExisting,
    affectedDeliverables,
    downstreamDependencies,
    newUnansweredDecisions: [
      {
        id: `change-miss-${Date.now()}`,
        text: `Acceptance criteria and v1 boundaries for "${trimmed}" are not yet defined.`,
        impact: 4,
        dependency: 4,
        rationale:
          "Unresolved change boundaries block accurate estimation and delivery sequencing.",
      },
    ],
    potentialRisks: [
      "Possible scope creep if added without phasing or deferring lower-priority items.",
    ],
    clarificationQuestions: [
      `Is "${trimmed}" mandatory for the initial launch, or can it be scoped as Phase 2?`,
      "What are the exact acceptance criteria for this proposed change?",
    ],
    decision: "pending",
    createdAt: new Date().toISOString(),
  };
}

export async function simulateScopeChange(
  proposedChange: string,
  brief: ScopeBrief,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ impact: ScopeChangeImpact; mode: AnalysisMode; provider: string }> {
  const config = resolveProviderConfig(env);
  if (!config) {
    return {
      impact: simulateChangeInDemoMode(proposedChange, brief),
      mode: "demo",
      provider: "deterministic-demo",
    };
  }

  const userPrompt = `Existing Brief Summary: ${brief.summary}
Confirmed Requirements: ${brief.confirmedRequirements.map((r) => r.text).join("; ")}
Deliverables: ${brief.deliverables.map((d) => d.title).join("; ")}

Proposed Change:
"""
${proposedChange}
"""`;

  let rawOutput: string;
  if (config.provider === "groq" || config.provider === "openai") {
    const url =
      config.provider === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
    const res = await fetchWithTransientRetry(url, () => ({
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
          { role: "system", content: SIMULATE_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(40000),
    }));
    if (!res.ok) {
      throw new Error(`Provider failed with status ${res.status}.`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    rawOutput = data.choices?.[0]?.message?.content ?? "";
  } else if (config.provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.model.trim()
    )}:generateContent`;
    const res = await fetchWithTransientRetry(url, () => ({
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": config.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SIMULATE_SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
      signal: AbortSignal.timeout(40000),
    }));
    if (!res.ok) {
      throw new Error(`Gemini failed with status ${res.status}.`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    rawOutput = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  } else {
    // Anthropic
    const res = await fetchWithTransientRetry(
      "https://api.anthropic.com/v1/messages",
      () => ({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": config.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: 1400,
          temperature: 0.2,
          system: SIMULATE_SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: AbortSignal.timeout(40000),
      })
    );
    if (!res.ok) {
      throw new Error(`Anthropic failed with status ${res.status}.`);
    }
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    rawOutput = data.content?.find((b) => b.type === "text")?.text ?? "";
  }

  const fenced = rawOutput.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const parsed = AISimulateChangeOutputSchema.safeParse(
    JSON.parse(fenced ? fenced[1].trim() : rawOutput.trim())
  );
  if (!parsed.success) {
    throw new Error("Scope change simulation failed schema validation.");
  }

  return {
    impact: {
      id: `change-${Date.now()}`,
      proposedChange: proposedChange.trim(),
      summary: parsed.data.summary,
      newOrModifiedRequirements: parsed.data.newOrModifiedRequirements,
      affectedExistingRequirements: parsed.data.affectedExistingRequirements,
      affectedDeliverables: parsed.data.affectedDeliverables,
      downstreamDependencies: parsed.data.downstreamDependencies,
      newUnansweredDecisions: parsed.data.newUnansweredDecisions.map((d, i) => ({
        id: `change-miss-${Date.now()}-${i + 1}`,
        text: d.text,
        impact: d.impact,
        dependency: d.dependency,
        rationale: d.rationale,
      })),
      potentialRisks: parsed.data.potentialRisks,
      clarificationQuestions: parsed.data.clarificationQuestions,
      decision: "pending",
      createdAt: new Date().toISOString(),
    },
    mode: "ai",
    provider: config.provider,
  };
}
