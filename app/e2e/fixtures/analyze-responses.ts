import type { AnalyzeResponse } from "../../src/types/brief";

export const BAKERY_REQUEST =
  "Build a modern website for our bakery. Customers should be able to see our products and contact us. We need it quickly.";

export const VALID_ANALYSIS_RESPONSE: AnalyzeResponse = {
  mode: "ai",
  provider: "gemini",
  model: "gemini-3.5-flash",
  brief: {
    originalRequest: BAKERY_REQUEST,
    summary: "Bakery website scope with product showcase and contact form.",
    targetTimeline: "To be confirmed",
    targetBudget: "To be confirmed",
    confirmedRequirements: [
      {
        id: "conf-1",
        text: "Display bakery products to customers",
        evidenceQuote: "see our products",
        evidenceVerified: true,
      },
      {
        id: "conf-2",
        text: "Provide a contact mechanism for customers",
        evidenceQuote: "contact us",
        evidenceVerified: true,
      },
    ],
    unclearRequirements: [
      {
        id: "unclear-1",
        text: "Define 'modern' visual and branding expectations",
        evidenceQuote: "modern website",
        evidenceVerified: true,
      },
    ],
    missingDecisions: [
      {
        id: "miss-1",
        text: "Hosting environment and domain ownership",
        impact: 4,
        dependency: 5,
      },
      {
        id: "miss-2",
        text: "Target launch date for 'quickly'",
        impact: 3,
        dependency: 3,
      },
    ],
    scopeRipples: [
      {
        id: "ripple-1",
        source: "Hosting environment and domain ownership",
        targetArea: "Infrastructure",
        possibleImpact: "May require DNS, SSL, and deployment setup.",
      },
    ],
    deliverables: [
      { id: "deliv-1", title: "Bakery product showcase MVP", completed: false },
      { id: "deliv-2", title: "Customer contact form", completed: false },
    ],
    clientQuestions: ["Do you have product photography and brand guidelines?"],
  },
};

export const MISSING_EVIDENCE_RESPONSE: AnalyzeResponse = {
  mode: "ai",
  provider: "gemini",
  model: "gemini-3.5-flash",
  brief: {
    originalRequest: BAKERY_REQUEST,
    summary: "Scope with unverified item.",
    targetTimeline: "To be confirmed",
    targetBudget: "To be confirmed",
    confirmedRequirements: [
      {
        id: "conf-1",
        text: "Online ordering with Stripe",
        evidenceQuote: null,
        evidenceVerified: false,
      },
    ],
    unclearRequirements: [],
    missingDecisions: [
      { id: "miss-1", text: "Payment gateway", impact: 5, dependency: 5 },
    ],
    scopeRipples: [],
    deliverables: [{ id: "deliv-1", title: "MVP", completed: false }],
    clientQuestions: ["Do you need online payments?"],
  },
};

export const AMBIGUOUS_REQUEST_RESPONSE: AnalyzeResponse = {
  mode: "ai",
  provider: "gemini",
  model: "gemini-3.5-flash",
  brief: {
    originalRequest:
      "Create a simple platform for managing our business. It should be fast and easy to use.",
    summary: "Highly ambiguous business platform request.",
    targetTimeline: "To be confirmed",
    targetBudget: "To be confirmed",
    confirmedRequirements: [
      {
        id: "conf-1",
        text: "Business management platform",
        evidenceQuote: "managing our business",
        evidenceVerified: true,
      },
    ],
    unclearRequirements: [
      {
        id: "unclear-1",
        text: "Subjective 'simple', 'fast', and 'easy to use' criteria",
        evidenceQuote: "fast and easy to use",
        evidenceVerified: true,
      },
    ],
    missingDecisions: [
      { id: "miss-1", text: "Core business modules", impact: 5, dependency: 5 },
    ],
    scopeRipples: [],
    deliverables: [{ id: "deliv-1", title: "Discovery workshop", completed: false }],
    clientQuestions: ["Which workflows must be managed in v1?"],
  },
};

export const PROVIDER_ERROR_RESPONSE = {
  status: 502,
  body: {
    error: "Gemini is temporarily unavailable (HTTP 429): Quota exceeded.",
  },
};

export const INVALID_API_RESPONSE = {
  status: 200,
  body: { invalid: true },
};
