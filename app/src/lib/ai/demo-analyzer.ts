import type { AIModelOutput } from "../validation/brief-schema.ts";
import type { ScopeBrief } from "../../types/brief.ts";
import { mapModelOutputToScopeBrief } from "./prompt.ts";

const VAGUE_TERMS: Array<{ pattern: RegExp; note: string }> = [
  {
    pattern: /\b(modern|sleek|clean|nice|polished|beautiful)\b/i,
    note: "Visual design expectations are subjective and need brand or reference examples.",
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
    note: "Open-ended phrasing leaves feature boundaries undefined.",
  },
];

const MISSING_DECISION_CHECKS: Array<{
  pattern: RegExp;
  decision: string;
  question: string;
  impact: number;
  dependency: number;
  targetArea: string;
  possibleImpact: string;
}> = [
  {
    pattern: /\b(login|auth|sign[- ]?in|sso|oauth|role|permission|admin|user account)\b/i,
    decision: "User authentication, access roles, and admin permissions are not mentioned.",
    question: "Who are the distinct user roles (e.g., guests, customers, admins) and what authentication method is required?",
    impact: 5,
    dependency: 5,
    targetArea: "Auth & Access Control",
    possibleImpact: "May require role-based access control, SSO, and separate admin vs. user views.",
  },
  {
    pattern: /\b(budget|cost|price|pricing|quote|\$\d+|£\d+|€\d+)\b/i,
    decision: "Budget range and commercial engagement model (fixed-scope vs. phased retainer) are not specified.",
    question: "What is your target budget range or preferred phasing for an initial MVP?",
    impact: 5,
    dependency: 4,
    targetArea: "Commercial & Phasing",
    possibleImpact: "May require splitting scope into Phase 1 MVP and Phase 2 enhancements.",
  },
  {
    pattern: /\b(deadline|launch|week|month|quarter|q[1-4]|202\d)\b/i,
    decision: "Target launch date and hard external deadlines are not defined.",
    question: "Are there fixed launch dates, events, or regulatory deadlines driving the schedule?",
    impact: 4,
    dependency: 4,
    targetArea: "Delivery Timeline",
    possibleImpact: "May require parallelizing workstreams or deferring non-critical integrations.",
  },
  {
    pattern: /\b(stripe|payment|billing|subscription|checkout|invoice|paypal)\b/i,
    decision: "Payment provider, billing model, and tax/refund handling rules are not specified.",
    question: "Which payment provider and pricing model (one-time, subscription, invoicing) do you need?",
    impact: 4,
    dependency: 4,
    targetArea: "Billing & Payments",
    possibleImpact: "May require webhook handling, invoice PDFs, and subscription state sync.",
  },
  {
    pattern: /\b(host|aws|vercel|azure|gcp|cloud|deploy|domain|server)\b/i,
    decision: "Hosting environment, cloud ownership, and deployment/CI expectations are unspecified.",
    question: "Do you have an existing cloud/hosting account (e.g., Vercel, AWS), or should we recommend one?",
    impact: 3,
    dependency: 4,
    targetArea: "Infrastructure & DevOps",
    possibleImpact: "May require provisioning cloud accounts, CI/CD pipelines, and environment secrets.",
  },
  {
    pattern: /\b(content|copy|branding|logo|figma|design|wireframe|brand)\b/i,
    decision: "Ownership of brand assets, UI design/Figma files, and copywriting is unconfirmed.",
    question: "Will you provide brand guidelines, UI designs, and copy, or should design be included in scope?",
    impact: 3,
    dependency: 3,
    targetArea: "UI/UX & Brand Assets",
    possibleImpact: "May require adding a dedicated UI/UX design sprint before engineering.",
  },
  {
    pattern: /\b(gdpr|hipaa|soc2|compliance|privacy|security|encryption|audit)\b/i,
    decision: "Data privacy, compliance, and security requirements are not addressed.",
    question: "Are there regulatory or data-residency requirements (e.g., GDPR, HIPAA, SOC 2) we must satisfy?",
    impact: 4,
    dependency: 3,
    targetArea: "Security & Compliance",
    possibleImpact: "May require audit logging, data-retention controls, and regional hosting.",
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

export function analyzeInDemoMode(projectRequest: string): ScopeBrief {
  const trimmed = projectRequest.trim();
  const clauses = splitClauses(trimmed);

  const confirmedRequirements: Array<{ text: string; evidenceQuote: string }> =
    [];
  const unclearRequirements: Array<{ text: string; evidenceQuote: string }> = [];

  for (const clause of clauses) {
    const vagueMatch = VAGUE_TERMS.find((entry) => entry.pattern.test(clause));
    if (vagueMatch && clause.length < 180) {
      unclearRequirements.push({
        text: vagueMatch.note,
        evidenceQuote: clause,
      });
    } else {
      confirmedRequirements.push({
        text: clause,
        evidenceQuote: clause,
      });
    }
  }

  if (confirmedRequirements.length === 0) {
    const fallbackQuote = clauses[0] ?? trimmed.slice(0, 120);
    confirmedRequirements.push({
      text: "Client wants to build and launch a software solution based on the submitted request.",
      evidenceQuote: fallbackQuote,
    });
  }

  if (unclearRequirements.length === 0) {
    const fallbackQuote = clauses[0] ?? trimmed.slice(0, 120);
    unclearRequirements.push({
      text: "Acceptance criteria and edge-case behaviors for the requested features are not yet detailed.",
      evidenceQuote: fallbackQuote,
    });
  }

  const missingDecisions: Array<{
    text: string;
    impact: number;
    dependency: number;
  }> = [];
  const scopeRipples: Array<{
    source: string;
    targetArea: string;
    possibleImpact: string;
  }> = [];
  const clientQuestions: string[] = [];

  for (const check of MISSING_DECISION_CHECKS) {
    if (!isDecisionMentioned(trimmed, check.pattern)) {
      missingDecisions.push({
        text: check.decision,
        impact: check.impact,
        dependency: check.dependency,
      });
      scopeRipples.push({
        source: check.decision,
        targetArea: check.targetArea,
        possibleImpact: check.possibleImpact,
      });
      clientQuestions.push(check.question);
    }
  }

  if (missingDecisions.length === 0) {
    missingDecisions.push({
      text: "Post-launch maintenance, analytics instrumentation, and support SLA ownership are not defined.",
      impact: 3,
      dependency: 2,
    });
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
    targetTimeline: "To be confirmed",
    targetBudget: "To be confirmed",
    confirmedRequirements: confirmedRequirements.slice(0, 8),
    unclearRequirements: unclearRequirements.slice(0, 8),
    missingDecisions: missingDecisions.slice(0, 8),
    scopeRipples: scopeRipples.slice(0, 6),
    deliverables: Array.from(new Set(deliverables)).slice(0, 8),
    clientQuestions: Array.from(new Set(clientQuestions)).slice(0, 8),
  };

  return mapModelOutputToScopeBrief(trimmed, output);
}
