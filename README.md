# BriefReady — Scope Intelligence

> **Proof before progress.**
> Turn vague, incomplete client project requests into evidence-linked, editable project briefs before quoting, planning, or writing code.

**Live Production Demo:** [https://briefready-scope-intelligence.vercel.app](https://briefready-scope-intelligence.vercel.app)
**Repository:** [https://github.com/rabit001/briefready-scope-intelligence](https://github.com/rabit001/briefready-scope-intelligence)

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
13. [Current Limitations](#13-current-limitations)
14. [Future Improvements / Round 3 Roadmap](#14-future-improvements--round-3-roadmap)
15. [Team and Acknowledgements](#15-team-and-acknowledgements)

---

## 1. Overview

BriefReady is an AI-powered project scope intelligence platform built for agencies, freelancers, and product teams. Instead of generating generic project plans or inventing missing requirements, BriefReady separates what the client **actually stated** from what is **unclear** and what **decisions are still missing**—backing every confirmed and unclear claim with deterministic source-quotation verification.

---

## 2. Problem Statement

Client project requests rarely arrive as clean specifications. They typically arrive as short, ambiguous emails or chat messages such as *"Build a modern website for our bakery. We need it quickly."*

When teams jump straight into estimating or building from vague requests:
- **Unstated assumptions** turn into unpaid scope creep.
- **Ambiguous adjectives** (*"modern"*, *"fast"*, *"simple"*) hide major engineering and design decisions.
- **AI assistants** often hallucinate requirements (inventing auth, payments, or deadlines) instead of flagging what is missing.

---

## 3. Our Solution

BriefReady enforces **"Proof before progress."** Every submitted request is analysed into an **Evidence-Linked Scope Ledger** where:
- **Confirmed** and **Unclear** items must be backed by verbatim quotations from the original request, verified deterministically before display.
- **Missing Decisions** never contain fabricated quotations and are ranked by **Impact (1–5) × Dependency (1–5)**.
- **Scope Ripple Map** highlights downstream areas that *may* be affected by unresolved decisions—explicitly labelled as **possible impacts only, not approved requirements**.

---

## 4. Core Features

- **Evidence-Linked Scope Ledger**: Separates every request into **Confirmed**, **Unclear**, and **Missing** classifications.
- **Exact Source Quotations & Deterministic Verification**: Verifies that every AI-supplied `evidenceQuote` is an actual substring of the original request (with whitespace and punctuation normalization); unverified quotes are stripped and flagged.
- **Decision Priority Radar (`Impact × Dependency`)**: Ranks missing decisions by editable `Impact (1–5) × Dependency (1–5)` scores (`P1–P25`).
- **Scope Ripple Map**: Visualizes downstream areas potentially impacted by unresolved decisions, clearly labelled as **possible impacts only**.
- **Editable Project Brief**: Inline editing for all sections, with unresolved `Target Timeline` and `Target Budget` defaulting to `"To be confirmed"`.
- **Client Questions & Deliverables Checklist**: Interactive deliverables checklist with completion tracking and numbered client discovery questions.
- **Copy & Markdown Download**: One-click **Copy Complete Brief** and **Download (.md)** export.
- **Live Analysis Timer & Approximate Waiting Estimate**: Real-time `MM:SS` elapsed timer, rolling-median approximate remaining time, and honest status labels without fake progress bars.

---

## 5. How BriefReady Works

```text
REQUEST  ──▶  EVIDENCE  ──▶  DECISIONS  ──▶  BRIEF
```

1. **REQUEST**: User pastes a raw client request (validated client- and server-side with Zod).
2. **EVIDENCE**: Server-side AI (or deterministic Demo Mode when no key is set) extracts Confirmed and Unclear items with verbatim source quotes, verified by `evidence-validator.ts`.
3. **DECISIONS**: Missing decisions are scored via `Impact × Dependency` and mapped to downstream **Scope Ripples** (possible impacts).
4. **BRIEF**: User edits requirements, scores, deliverables, and questions, then copies or downloads the complete Markdown brief.

---

## 6. System Architecture

- **Next.js Frontend (`app/src/components/`)**: `BriefWorkspace`, `EvidenceLedgerCard`, `DecisionPriorityRadar`, `ScopeRippleMap`, `DeliverablesCard`, and `EditableListCard`.
- **Server-Side API Route (`app/src/app/api/analyze/route.ts`)**: `POST /api/analyze` (`maxDuration = 60`) delegating to `analyze-handler.ts` with Zod request validation.
- **AI Provider Integration (`app/src/lib/ai/provider.ts`)**: Server-side `fetch` abstraction supporting Gemini (`gemini-3.5-flash` with `thinkingBudget: 0`), OpenAI, and Anthropic, with bounded transient retries (`429/500/502/503/504`) and explicit **Deterministic Demo Mode** (`demo-analyzer.ts`) when no API key is configured.
- **Evidence Validation (`app/src/lib/ai/evidence-validator.ts`)**: Deterministic substring and offset verification ensuring fabricated quotes are never marked as verified.
- **Browser `localStorage` (`app/src/lib/brief/storage.ts`)**: Hydration-safe draft persistence via `useSyncExternalStore` with stale-brief protection.

---

## 7. Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4
- **Validation**: Zod v4
- **AI Integration**: Server-side REST (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) + Deterministic Demo Mode
- **Testing**: Node.js built-in test runner (`node --test`)

---

## 8. Application Screenshots

Live browser verification screenshots were captured during Milestone 4 and Milestone 6.5 verification runs. Repository-hosted screenshots are not yet committed under `docs/`; see the [Live Production Demo](https://briefready-scope-intelligence.vercel.app) to inspect the live UI directly.

---

## 9. Live Production Demo

- **URL**: [https://briefready-scope-intelligence.vercel.app](https://briefready-scope-intelligence.vercel.app)
- **Verified AI Mode**: Running `gemini-3.5-flash` server-side with `thinkingBudget: 0` and deterministic evidence verification.

---

## 10. Local Installation and Setup

All application commands run from the `app/` directory:

```bash
git clone https://github.com/rabit001/briefready-scope-intelligence.git
cd briefready-scope-intelligence/app
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 11. Environment Variables

Copy `app/.env.example` to `app/.env.local` (never commit `.env*` files):

```bash
cp app/.env.example app/.env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `BRIEFREADY_AI_PROVIDER` | No | Explicitly choose `groq`, `gemini`, `openai`, or `anthropic`. Auto-detects if omitted (Groq primary). |
| `GROQ_API_KEY` | No | Groq API key (primary provider). |
| `GROQ_MODEL` | No | Groq model identifier (default: `llama-3.3-70b-versatile`). |
| `GEMINI_API_KEY` | No | Google Gemini API key (fallback provider). |
| `GEMINI_MODEL` | No | Gemini model identifier (e.g., `gemini-3.5-flash`). |
| `OPENAI_API_KEY` | No | OpenAI API key (default model: `gpt-4o-mini`). |
| `OPENAI_MODEL` | No | Override OpenAI model name. |
| `ANTHROPIC_API_KEY` | No | Anthropic API key (default model: `claude-3-5-haiku-latest`). |
| `ANTHROPIC_MODEL` | No | Override Anthropic model name. |

> **Demo Mode:** If no AI API key is configured on the server, BriefReady automatically runs in **Deterministic Demo Mode** and clearly labels the output as rule-based rather than AI-generated.

---

## 12. Running Tests and Quality Checks

```bash
cd app
npm test
npm run lint
npm run build
```

- `npm test`: Runs **36 unit & API tests** across 9 suites (`analysis-timer`, `analyzer`, `api-analyze`, `brief-schema`, `evidence-validator`, `format-brief`).
- `npm run lint`: Runs ESLint (`eslint-config-next`).
- `npm run build`: Runs Next.js production build.

---

## 13. Current Limitations

- **No multi-user authentication**: Single-user workspace without login or team roles.
- **No server-side database history**: Drafts are persisted in browser `localStorage` only.
- **No direct PDF/DOCX export**: Supports clipboard copy and `.md` file download.
- **OpenAI and Anthropic live integrations**: Implemented and unit-tested with mocked `fetch`, but not yet production-verified against live endpoints (Gemini is live-verified).

---

## 14. Future Improvements / Round 3 Roadmap

1. **Streaming Analysis Responses (SSE)**: Stream partial analysis output to reduce perceived waiting time.
2. **Server-Side Persistence & Shareable Brief Links**: Store briefs in a database with read-only client sign-off links.
3. **Scope Change Audit Log**: Track differences between the initial AI baseline and the final edited brief.

---

## 15. Team and Acknowledgements

Built by **Rabit Mansuri** for **CodeWarriors India 2026 (Round 2)**.
