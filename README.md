# Malu’s TOEFL Coach

An identity-aware TOEFL iBT practice application on OpenAI Sites. The product stores real responses in D1, updates skill mastery, computes account-specific score estimates, persists diagnostics and mock-test state, stores consented audio privately in R2, and keeps mistakes available for spaced review.

All displayed predictions are unofficial estimates and are not produced, reviewed, or endorsed by ETS.

## What is implemented

- Server-scored adaptive practice with persisted responses and mistake entries.
- A resumable four-skill diagnostic whose baseline depends on submitted answers.
- Empty score states before evidence exists; raw accuracy stays separate from prediction.
- D1-backed mastery, snapshots, rate limits, strict deadlines, and five-second mock autosave.
- A typed original bank covering every current task type, plus vocabulary and grammar modules.
- MediaRecorder capture, private R2 playback/deletion, separate storage and training consent records.
- Optional named Gemini adapters for transcription, text-to-speech, tutoring, and schema-constrained evaluations.
- Deterministic Listen-and-Repeat word alignment and mandatory verbatim-evidence validation.

When `GEMINI_API_KEY` is absent, speech, scored AI feedback, and tutoring return `503 { configured: false }`. The interface explains that the capability is unavailable; it never fabricates a transcript, score, or tutor reply.

## Local setup

Requires Node.js 22.13 or newer.

1. Copy `.env.example` to `.env.local`.
2. Run `npm install`.
3. Run `npm run dev`.

The local Sites runtime supplies D1 (`DB`), R2 (`FILES`), and a development identity. Identity headers are trusted only on localhost or behind the authenticated `*.chatgpt.site` edge with its Cloudflare marker; other hosts fail closed.

## Quality gates

- `npm run check:literal-scores`
- `npm run check:dead-modules`
- `npm run check:content`
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run test:e2e`
- `npm run build`

`npm run check` runs the complete CI sequence.

## Optional Gemini configuration

Set these as server-side hosted secrets or values; never use a `NEXT_PUBLIC_` prefix:

- `GEMINI_API_KEY`
- `GEMINI_EVALUATION_MODEL` (default `gemini-3.7-flash`)
- `GEMINI_TUTOR_MODEL` (default `GEMINI_EVALUATION_MODEL`)
- `GEMINI_TRANSCRIBE_MODEL` (default `gemini-3.5-transcribe`)
- `GEMINI_TTS_MODEL` (default `gemini-3.1-flash-tts-preview`)

The adapter records provider, model, rubric version, and prompt version with each evaluation. Output is schema-validated and rejected when purported student quotations are not present in the actual submission.

## Deployment

The repository contains `.openai/hosting.json` for the existing OpenAI Sites project. The Worker imports every `drizzle/*.sql` file into its server bundle in filename order. At startup, `lib/server/schema.ts` applies those statements to the bound D1 database behind one memoized promise and verifies every table declared by the migrations. The same bootstrap runs for local Vinext development, clean E2E/CI databases, and published Sites Workers; it does not depend on an undocumented hosting migration hook and does not run DDL per request.
