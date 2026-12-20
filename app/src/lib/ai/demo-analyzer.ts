import type { AIModelOutput } from "../validation/brief-schema.ts";
import type { ScopeBrief } from "../../types/brief.ts";
import { mapModelOutputToScopeBrief } from "./prompt.ts";

const VAGUE_TERMS: Array<{ pattern: RegExp; note: string }> = [
  {
    pattern: /\b(modern|sleek|clean|nice|polished|beautiful)\b/i,
    note: "Visual design expectations ('modern/clean') are subjective and need brand or reference examples.",
  },
  {
    pattern: /\b(fast|quick|soon|asap|urgent|tight timeline)\b/i,
    note: "Timeline urgency is mentioned without a target launch date or milestone schedule.",
  },
  {
    pattern: /\b(scalable|enterprise|high[- ]traffic|performant|robust)\b/i,
    note: "Scalability/performance targets are unquantified (expected concurrent users, SLA, or data volume).",
  },
  {
    pattern: /\b(ai[- ]powered|smart|intelligent|automation|chatbot|llm)\b/i,
    note: "AI/automation capabilities are mentioned without defining exact inputs, outputs, accuracy, or model constraints.",
  },
  {
    pattern: /\b(simple|easy|user[- ]friendly|intuitive|seamless)\b/i,
    note: "Usability goals are stated broadly without defining target user personas or key user flows.",
  },
  {
    pattern: /\b(like\s+[A-Z][a-zA-Z0-9]+|similar to\s+[a-zA-Z0-9]+)\b/,
    note: "Product comparison is used as shorthand instead of listing which exact workflows must be replicated.",
  },
  {
    pattern: /\b(etc\.?|and more|various|some kind of|maybe|probably)\b/i,
    note: "Open-ended phrasing ('etc.', 'maybe', 'various') leaves feature boundaries undefined.",
  },
];

const MISSING_DECISION_CHECKS: Array<{
  pattern: RegExp;
  decision: string;
  question: string;
}> = [
  {
    pattern: /\b(login|auth|sign[- ]?in|sso|oauth|role|permission|admin|user account)\b/i,
    decision: "",
    question: "",
  },
  {
    pattern: /\b(budget|cost|price|pricing|quote|\$\d+|£\d+|€\d+)\b/i,
    decision: "Budget range and commercial engagement model (fixed-scope vs. phased retainer) are not specified.",
    question: "What is your target budget range or preferred phasing for an initial MVP?",
  },
  {
    pattern: /\b(deadline|launch|week|month|quarter|q[1-4]|202\d)\b/i,
    decision: "Target launch date and hard external deadlines are not defined.",
    question: "Are there fixed launch dates, events, or regulatory deadlines driving the schedule?",
  },
  {
    pattern: /\b(stripe|payment|billing|subscription|checkout|invoice|paypal)\b/i,
    decision: "Payment provider, billing model, and tax/refund handling rules are not specified.",
    question: "Which payment provider and pricing model (one-time, subscription, invoicing) do you need?",
  },
  {
    pattern: /\b(host|aws|vercel|azure|gcp|cloud|deploy|domain|server)\b/i,
    decision: "Hosting environment, cloud ownership, and deployment/CI expectations are unspecified.",
    question: "Do you have an existing cloud/hosting account (e.g., Vercel, AWS), or should we recommend one?",
  },
  {
    pattern: /\b(content|copy|branding|logo|figma|design|wireframe|brand)\b/i,
    decision: "Ownership of brand assets, UI design/Figma files, and copywriting is unconfirmed.",
    question: "Will you provide brand guidelines, UI designs, and copy, or should design be included in scope?",
  },
  {
    pattern: /\b(gdpr|hipaa|soc2|compliance|privacy|security|encryption|audit)\b/i,
    decision: "Data privacy, compliance, and security requirements are not addressed.",
    question: "Are there regulatory or data-residency requirements (e.g., GDPR, HIPAA, SOC 2) we must satisfy?",
  },
];

function splitClauses(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

function isDecisionMentioned(text: string, pattern: RegExp): boolean {
  const clauses = splitClauses(text);
  const negationPattern =
    /\b(not decided|aren't decided|isn't decided|undecided|tbd|to be decided|not sure|unknown|no budget|no timeline)\b/i;
  return clauses.some(
    (clause) => pattern.test(clause) && !negationPattern.test(clause)
  );
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const normalized = item.trim();
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(normalized);
    }
  }
  return result;
}

export function analyzeInDemoMode(projectRequest: string): ScopeBrief {
  const trimmed = projectRequest.trim();
  const clauses = splitClauses(trimmed);

  const confirmedRequirements: string[] = [];
  const unclearRequirements: string[] = [];

  for (const clause of clauses) {
    const hasVagueSignal = VAGUE_TERMS.some((entry) => entry.pattern.test(clause));
    if (hasVagueSignal && clause.length < 140) {
      unclearRequirements.push(`"${clause}" — contains subjective or unquantified scope.`);
    } else {
      confirmedRequirements.push(clause);
    }
  }

  for (const entry of VAGUE_TERMS) {
    if (entry.pattern.test(trimmed)) {
      unclearRequirements.push(entry.note);
    }
  }

  if (confirmedRequirements.length === 0) {
    confirmedRequirements.push(
      "Client wants to build and launch a software solution based on the submitted request."
    );
  }

  if (unclearRequirements.length === 0) {
    unclearRequirements.push(
      "Acceptance criteria and edge-case behaviors for the requested features are not yet detailed."
    );
  }

  const missingDecisions: string[] = [];
  const clientQuestions: string[] = [];

  const hasAuthMention = isDecisionMentioned(
    trimmed,
    MISSING_DECISION_CHECKS[0].pattern
  );
  if (!hasAuthMention) {
    missingDecisions.push(
      "User authentication, access roles, and admin permissions are not mentioned."
    );
    clientQuestions.push(
      "Who are the distinct user roles (e.g., guests, customers, admins) and what authentication method is required?"
    );
  }

  for (const check of MISSING_DECISION_CHECKS.slice(1)) {
    if (!isDecisionMentioned(trimmed, check.pattern) && check.decision) {
      missingDecisions.push(check.decision);
      clientQuestions.push(check.question);
    }
  }

  if (missingDecisions.length === 0) {
    missingDecisions.push(
      "Post-launch maintenance, analytics instrumentation, and support SLA ownership are not defined."
    );
  }

  clientQuestions.push(
    "What are the top 3 must-have capabilities for v1 versus nice-to-have items for later phases?"
  );

  const deliverables: string[] = [
    "Signed-off MVP scope specification and user flow map",
    "Core application implementation matching confirmed requirements",
  ];

  if (/\b(api|integration|webhook|sync|crm|erp|stripe|payment)\b/i.test(trimmed)) {
    deliverables.push("Third-party API integration and error-handling verification");
  }
  if (/\b(dashboard|portal|admin|analytics|report)\b/i.test(trimmed)) {
    deliverables.push("Role-based dashboard / management interface");
  }
  if (/\b(mobile|ios|android|responsive)\b/i.test(trimmed)) {
    deliverables.push("Responsive mobile and desktop QA verification");
  }
  deliverables.push("Staging deployment, UAT walkthrough, and production handoff");

  const output: AIModelOutput = {
    summary: `Deterministic scope breakdown of the ${clauses.length}-part request: ${confirmedRequirements.length} confirmed item(s), ${unclearRequirements.length} unclear area(s), and ${missingDecisions.length} missing decision(s).`,
    confirmedRequirements: dedupe(confirmedRequirements).slice(0, 8),
    unclearRequirements: dedupe(unclearRequirements).slice(0, 8),
    missingDecisions: dedupe(missingDecisions).slice(0, 8),
    deliverables: dedupe(deliverables).slice(0, 8),
    clientQuestions: dedupe(clientQuestions).slice(0, 8),
  };

  return mapModelOutputToScopeBrief(trimmed, output);
}
