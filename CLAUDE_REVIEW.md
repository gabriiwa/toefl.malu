# Claude review handoff

Please review this repository as a senior full-stack engineer, AI product architect, UX designer, and English-learning product specialist. The live build is:

https://malus-toefl-coach.gabriiwa.chatgpt.site

## What was built

Malu's TOEFL Coach is a full-stack TOEFL iBT study product built for the January 2026 task structure. It includes signed-in persistence, onboarding, an adaptive study plan, lessons, practice, diagnostics and simulations, speaking recording, writing and speaking evaluation contracts, an AI tutor, a mistake notebook, progress analytics, accessibility preferences, and privacy controls.

The app is deployed on OpenAI Sites with a Cloudflare Worker runtime, D1 storage, and private R2 audio storage. It can run without paid AI services using deterministic schema-valid feedback; external providers are replaceable behind the interfaces in `lib/ai/providers.ts`.

## Suggested review order

1. Read `README.md` and `docs/architecture.md`.
2. Run `npm install`, then `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
3. Inspect the main product surface in `app/components/coach-app.tsx` and API authorization in `app/api`.
4. Review the January 2026 blueprint in `config/test-blueprints.ts` and scoring/adaptation logic in `lib`.
5. Compare the deployed experience with the implementation, especially mobile behavior, keyboard access, empty/error states, persistence, and privacy flows.

## Review priorities

- Functional defects or controls that appear interactive but do not complete their action.
- Authentication, ownership checks, secret handling, upload validation, rate limiting, and deletion behavior.
- TOEFL accuracy, pedagogical usefulness, accessibility, and misleading score claims.
- Data consistency between the UI, route handlers, D1 schema, and provider contracts.
- Maintainability risks, duplicated state, oversized components, and missing automated coverage.

Please report findings by severity with file paths and reproducible steps. Separate confirmed defects from recommendations. Do not assume the deterministic evaluator is intended to equal production-quality speech or writing assessment; that limitation is documented and external providers are deliberately pluggable.
