# 99 Group Employee Quiz Builder

An MVP for 99 Group Learning Hub. Employees enter a property-industry topic, choose quiz settings, and receive an AI-generated multiple-choice quiz in English, Indonesian, or bilingual format.

## Main features

- Quiz configuration: topic, 5/10/15/20 questions, Easy/Medium/Hard, language mode, optional reference material.
- AI generation through Google Gemini, with structured JSON output validated by Zod on the server.
- One-question-at-a-time quiz with navigation, progress indicator, answer changes, and submit gating.
- Results: score, percentage, correct/incorrect counts, and per-question review with explanations.
- Interface in English and Indonesian.
- Quiz state lives in React state only. No database, no authentication.

## Technology stack

- Next.js (App Router) and TypeScript
- Tailwind CSS
- `@google/genai` (Gemini API)
- Zod
- Next.js Route Handlers for the backend

## Installation

```bash
pnpm install
cp .env.example .env.local
```

## Environment variables

| Name             | Description                                                    |
| ---------------- | -------------------------------------------------------------- |
| `GEMINI_API_KEY` | Gemini API key. Server-only; never sent to the browser.        |
| `GEMINI_MODEL`   | Gemini model ID to use for generation (for example, a current Flash model from Google's model list). |

Set both values in `.env.local` locally, or in your hosting provider's secret store in production. Do not commit real credentials.

## Obtaining a Gemini API key

1. Open Google AI Studio and sign in with a Google account.
2. Create an API key from the API keys page.
3. Copy the key into `GEMINI_API_KEY`.
4. Pick a model ID from Google's current model list and set it as `GEMINI_MODEL`.

## Running locally

```bash
pnpm dev
```

Open http://localhost:3000.

Run checks:

```bash
pnpm exec tsc --noEmit
pnpm build
```

## Deployment

Deploy to Vercel or any Next.js-compatible host. Add `GEMINI_API_KEY` and `GEMINI_MODEL` as environment variables for the target environment, then run the production build.

## AI integration

- `app/api/quiz/generate/route.ts` is the only entry point to Gemini. It validates the request with Zod, builds the system and generation prompts from `lib/prompts/`, and calls Gemini from the server.
- Gemini is asked for JSON matching a response schema. The output is then validated again with Zod: exact question count, exactly four options (A–D), exactly one correct answer, an explanation for every question, and the language fields required by the selected mode.
- Invalid or incomplete output returns a clear error. The app does not fill gaps with invented content.
- Reference material is length-limited and, when provided, is passed to the model as the source of truth.
- Missing configuration, rejected keys, rate limits, and service errors each map to a specific user-facing message.

## Known limitations

- Factual accuracy depends on the model. Review generated quizzes before using them for assessment. Without reference material, the model may not reflect current market data or regulations.
- No persistence: quizzes and scores are lost on refresh.
- No authentication, rate limiting per user, or usage analytics.
- Generation for larger quizzes can take up to a minute.
