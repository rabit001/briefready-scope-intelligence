# BriefReady — Scope Intelligence

> **Proof before progress.**  
> Turn vague, incomplete client project requests into evidence-linked, editable project briefs before quoting, planning, or writing code.

**Live Production Demo:** [https://briefready-scope-intelligence.vercel.app](https://briefready-scope-intelligence.vercel.app)  
**GitHub Repository:** [https://github.com/rabit001/briefready-scope-intelligence](https://github.com/rabit001/briefready-scope-intelligence)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Problem Statement](#2-problem-statement)
3. [Our Solution](#3-our-solution)
4. [Core Features](#4-core-features)
5. [How BriefReady Works](#5-how-briefready-works)
6. [System Architecture](#6-system-architecture)
7. [Technology Stack](#7-technology-stack)
8. [Application Screenshots](#8-application-screenshots)
9. [Live Production Demo](#9-live-production-demo)
10. [Local Installation and Setup](#10-local-installation-and-setup)
11. [Environment Variables](#11-environment-variables)
12. [Running Tests and Quality Checks](#12-running-tests-and-quality-checks)
13. [Deployment and Verification](#13-deployment-and-verification)
14. [Current Limitations](#14-current-limitations)
15. [Future Improvements / Round 3 Roadmap](#15-future-improvements--round-3-roadmap)
16. [Team and Acknowledgements](#16-team-and-acknowledgements)

---

## 1. Overview

BriefReady is an AI-powered project scope intelligence platform built for agencies, freelancers, and product teams. It helps teams understand what a client has actually requested before estimating cost, setting timelines, or beginning implementation.

Rather than generating a generic project plan or filling gaps with assumptions, BriefReady separates the request into **Confirmed**, **Unclear**, and **Missing Decisions**. Confirmed and unclear items are supported by source quotations, while missing decisions are presented transparently for follow-up.

The platform follows one principle: **Proof before progress.**

---

## 2. Problem Statement

Client project requests rarely arrive as complete specifications. They often come through short emails, messages, or informal descriptions such as *"Build a modern website for our bakery. We need it quickly."*

Starting work from incomplete requests can lead to:
- **Unstated assumptions** becoming unpaid scope creep.
- **Ambiguous language** such as "modern", "fast", or "simple" hiding important design and engineering decisions.
- **Unclear estimates** because budget, timeline, integrations, and acceptance criteria have not been confirmed.
- **Unreliable AI-generated plans** that may present invented requirements as if the client had approved them.

BriefReady addresses this early-stage uncertainty by making evidence and unresolved decisions visible.

---

## 3. Our Solution

BriefReady turns a raw client request into an editable, evidence-linked scope brief.

- **Confirmed and Unclear items** are supported by quotations from the original request and checked by deterministic evidence validation.
- **Missing Decisions** identify information that the client has not supplied. They do not receive fabricated source quotations.
- **Decision Priority Radar** ranks unresolved decisions using editable Impact and Dependency scores.
- **Conflict & Constraint Analysis** highlights potential trade-offs and unresolved constraints across the request.
- **Scope Ripple Map** shows areas that may be affected by unresolved decisions. These are clearly labelled as possible impacts, not approved requirements.
- **Editable Project Brief** gives the user a structured starting point for client discussion and project planning.

The output is designed to support better conversations and decisions, not to silently turn assumptions into commitments.

---

## 4. Core Features

### Evidence-Linked Scope Ledger
Classifies extracted information into:
- **Confirmed:** explicitly stated in the client request.
- **Unclear:** mentioned, but not sufficiently defined.
- **Missing:** a decision or detail that has not been provided.

### Exact Source Quotations & Deterministic Verification
Checks whether each AI-supplied evidence quotation exists in the original request, using normalization for whitespace and punctuation. Unverified quotations are not treated as verified evidence.

### Decision Priority Radar
Ranks missing decisions using **Impact (1–5) × Dependency (1–5)**. Scores are editable, producing a priority range from P1 to P25.

### Conflict & Constraint Analysis
Identifies potential conflicts, trade-offs, and constraints in the submitted request, helping users recognize where scope, timeline, budget, or technical decisions may affect one another. Findings are presented for review rather than treated as client-approved changes.

### Scope Ripple Map
Visualizes downstream areas that may be affected by unresolved decisions. Ripple items are explicitly labelled as possible impacts only.

### Editable Project Brief
Allows users to edit the generated brief. Unresolved values such as target timeline and target budget can remain marked as **"To be confirmed"** rather than being guessed.

### Client Questions & Deliverables Checklist
Provides discovery questions for the client and an interactive checklist to track deliverables.

### Copy & Markdown Download
Supports one-click copying of the complete brief and downloading it as a Markdown file.

### Live Analysis Timer
Displays elapsed analysis time and an approximate waiting estimate, with status labels rather than misleading fake progress indicators.

### Local Draft Persistence
Uses browser `localStorage` to retain the working draft locally. The current version does not provide server-side project history or multi-user synchronization.

---

## 5. How BriefReady Works

```text
REQUEST  ──▶  EVIDENCE  ──▶  DECISIONS  ──▶  ANALYSIS  ──▶  BRIEF
```

1. **REQUEST:** The user submits a raw client request. Input is validated on the client and server using Zod.
2. **EVIDENCE:** Server-side AI analyses the request and extracts Confirmed and Unclear items with source quotations.
3. **VALIDATION:** The evidence validator checks quotations against the original request. Unsupported quotations are stripped or flagged rather than accepted as verified evidence.
4. **DECISIONS:** Missing decisions are identified and prioritized using Impact × Dependency scores.
5. **ANALYSIS:** Conflict & Constraint Analysis and the Scope Ripple Map surface potential trade-offs and downstream effects.
6. **BRIEF:** The user reviews and edits the brief, deliverables, priorities, and client questions, then copies or downloads the Markdown output.

---

## 6. System Architecture

- **Frontend:** Next.js App Router application with React components for the workspace, Evidence Ledger, Decision Priority Radar, Conflict & Constraint Analysis, Scope Ripple Map, deliverables, and editable brief sections.
- **API:** Server-side `POST /api/analyze` route with request validation and a dedicated analysis handler.
- **AI Provider Layer:** Server-side provider abstraction. The deployed production configuration uses **Groq** with model **`openai/gpt-oss-120b`**. Gemini is configured as the fallback provider. Provider credentials are read from server environment variables and are not exposed to the browser.
- **Evidence Validation:** Deterministic validation checks AI-provided quotations against the original request before they are presented as verified evidence.
- **Draft Storage:** Browser `localStorage` provides local draft persistence; no server-side project database is currently used.
- **Deployment:** Production application is hosted on Vercel.

---

## 7. Technology Stack

| Layer | Technologies |
| --- | --- |
| Framework | Next.js 16, React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Validation | Zod |
| AI integration | Server-side provider abstraction; Groq primary in production, Gemini fallback |
| Testing | Unit tests, API tests, Playwright end-to-end tests |
| Deployment | Vercel |
| Version control and CI | Git, GitHub, GitHub Actions |

---

## 8. Application Screenshots

The current production interface can be inspected through the [Live Production Demo](https://briefready-scope-intelligence.vercel.app).

The repository does not currently maintain a committed screenshot gallery. The live application is the reference for the latest interface and feature behaviour.

---

## 9. Live Production Demo

**Production URL:** [https://briefready-scope-intelligence.vercel.app](https://briefready-scope-intelligence.vercel.app)

The deployed application was verified using the production Groq configuration:
- **Provider:** Groq
- **Model:** `openai/gpt-oss-120b`
- **Analysis API:** `POST /api/analyze` returned HTTP 200 during the recorded verification.
- **Result:** Structured analysis completed successfully.
- **Browser verification:** No console errors or failed network requests were reported in the final verification run.

The production provider and model are deployment configuration values and may be changed independently of the source code.

---

## 10. Local Installation and Setup

### Prerequisites
- Node.js 22 or a compatible supported version.
- npm.
- An AI provider API key for live AI analysis. Without a configured key, the application can use its clearly labelled deterministic Demo Mode where supported.

### Installation

Run the following commands from a terminal:

```bash
git clone https://github.com/rabit001/briefready-scope-intelligence.git
cd briefready-scope-intelligence/app
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

---

## 11. Environment Variables

Create `app/.env.local` using `app/.env.example` as a reference. Never commit real credentials or API keys.

| Variable | Purpose |
| --- | --- |
| `BRIEFREADY_AI_PROVIDER` | Optional provider selection, such as `groq` or `gemini`. |
| `GROQ_API_KEY` | Groq API key. |
| `GROQ_MODEL` | Groq model identifier. Production was verified with `openai/gpt-oss-120b`. |
| `GEMINI_API_KEY` | Gemini fallback provider API key. |
| `GEMINI_MODEL` | Optional Gemini model override. |
| `OPENAI_API_KEY` | Optional OpenAI provider credential if that provider is selected and configured. |
| `OPENAI_MODEL` | Optional OpenAI model override. |
| `ANTHROPIC_API_KEY` | Optional Anthropic provider credential if that provider is selected and configured. |
| `ANTHROPIC_MODEL` | Optional Anthropic model override. |

**Security note:** API keys must remain server-side. Do not add secrets to client-side variables, source files, screenshots, or public repository commits.

**Demo Mode:** When no AI provider key is configured, the application can use deterministic Demo Mode and should identify the output as rule-based rather than AI-generated.

---

## 12. Running Tests and Quality Checks

Run commands from the `app/` directory:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
npm run test:e2e
```

### Recorded verification results

- **Unit tests:** 56/56 passed across 12 test suites.
- **End-to-end tests:** 5/5 passed.
- **ESLint:** 0 errors and 0 warnings.
- **TypeScript:** `npx tsc --noEmit` passed.
- **Production build:** `npm run build` passed.
- **GitHub Actions:** The recorded CI workflow for the merged implementation completed successfully.

These results describe the recorded verification run; they are not a guarantee that every future environment or configuration will behave identically.

---

## 13. Deployment and Verification

- **Hosting:** Vercel.
- **Production URL:** [BriefReady — Scope Intelligence](https://briefready-scope-intelligence.vercel.app)
- **Repository:** [rabit001/briefready-scope-intelligence](https://github.com/rabit001/briefready-scope-intelligence)
- **Merged implementation PR:** [Pull Request #1](https://github.com/rabit001/briefready-scope-intelligence/pull/1)
- **Merge commit:** [`f89edcd`](https://github.com/rabit001/briefready-scope-intelligence/commit/f89edcd487b55e6dddd8476d454ef8b2e69f0198)

The implementation PR was merged into `main`. The associated recorded GitHub Actions CI run completed successfully. The production API and browser were subsequently verified with the Groq production configuration described above.

---

## 14. Current Limitations

- **No multi-user authentication:** The current workspace does not provide login, team roles, or shared access.
- **No server-side project history:** Draft persistence is local to the browser through `localStorage`.
- **No direct PDF/DOCX export in the application:** The app supports copying the brief and downloading Markdown.
- **No real-time collaboration:** Multiple users cannot edit the same brief together.
- **AI output requires review:** Evidence checks help prevent unsupported quotations from being presented as verified, but users should still review analysis, priorities, conflicts, and possible ripple effects before making project commitments.
- **Provider availability:** Live analysis depends on the selected provider's service availability, credentials, model access, and usage limits.

---

## 15. Future Improvements / Round 3 Roadmap

1. **Streaming Analysis Responses:** Stream partial analysis output to improve perceived responsiveness.
2. **Server-Side Persistence & Shareable Brief Links:** Store briefs securely and support read-only client review or sign-off links.
3. **Scope Change Audit Log:** Track differences between the initial analysis and the final edited brief.
4. **Stronger Review and Export Workflows:** Improve review history and add additional export formats where useful.
5. **Expanded Validation:** Continue strengthening automated tests for evidence handling, conflict analysis, and edge cases.

---

## 16. Team and Acknowledgements

Built by **Rabit Mansuri** for **CodeWarriors India 2026 — Round 2**.

**Team:** ScopeForge

---

**BriefReady — Scope Intelligence**  
*Proof before progress.*
