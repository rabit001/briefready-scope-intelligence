# briefready-scope-intelligence
AI-powered project scope analysis and brief generation platform

## Overview

BriefReady turns vague or incomplete client project requests into structured, editable project briefs. Every brief separates:

1. **Confirmed requirements** — explicitly stated facts and constraints
2. **Unclear requirements** — subjective or unquantified scope needing clarification
3. **Missing decisions** — critical technical, timeline, and commercial gaps
4. **Deliverables checklist** — interactive, editable milestone checklist
5. **Client questions** — targeted discovery questions to ask before quoting or building

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4
- **Validation:** Zod
- **AI Integration:** Server-side provider abstraction (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY`) with clearly labelled **Deterministic Demo Mode** when no key is configured
- **Persistence:** Browser `localStorage` draft persistence

## Environment Variables

Copy `app/.env.example` to `app/.env.local` (never commit `.env*` files):

```bash
cp app/.env.example app/.env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `BRIEFREADY_AI_PROVIDER` | No | Explicitly choose `openai`, `anthropic`, or `gemini`. Auto-detects if omitted. |
| `OPENAI_API_KEY` | No | OpenAI API key (default model: `gpt-4o-mini`). |
| `OPENAI_MODEL` | No | Override OpenAI model name. |
| `ANTHROPIC_API_KEY` | No | Anthropic API key (default model: `claude-3-5-haiku-latest`). |
| `ANTHROPIC_MODEL` | No | Override Anthropic model name. |
| `GEMINI_API_KEY` | No | Google Gemini API key (default model: `gemini-2.5-flash`). |
| `GEMINI_MODEL` | No | Override Gemini model name. |

> **Demo Mode:** If no AI API key is configured on the server, BriefReady automatically runs in **Deterministic Demo Mode** and clearly labels the output as rule-based rather than AI-generated.

## Local Development Commands

All application commands run from the `app/` directory:

```bash
cd app
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Quality Checks

```bash
cd app
npm test
npm run lint
npm run build
```
