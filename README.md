# Malu’s TOEFL Coach

A production-oriented TOEFL iBT study application for the January 2026 task structure. It includes identity-aware persistence, adaptive practice, lessons, a configurable diagnostic and simulator, MediaRecorder speaking practice, writing and speaking evaluation contracts, private audio storage, analytics, privacy controls, and original scalable seed content.

All displayed score predictions are unofficial estimates on the 0–120 scale and are not produced, reviewed, or endorsed by ETS.

## Local setup

Requirements: Node.js 22.13 or newer.

1. Copy `.env.example` to `.env.local` and keep optional provider values empty for the deterministic local evaluator.
2. Install dependencies with `npm install`.
3. Generate the D1 migration with `npm run db:generate` after schema changes.
4. Start the app with `npm run dev` and open the printed local URL. The local Sites runtime supplies a development sign-in identity.

Quality checks:

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:e2e` for the critical browser journey

## AI-provider configuration

The application runs without paid services using deterministic, schema-valid demo feedback. For production, configure `AI_PROVIDER_URL`, `AI_PROVIDER_API_KEY`, and `AI_PROVIDER_MODEL` as hosted server values. The provider must expose `speaking/evaluate` and `writing/evaluate` JSON endpoints matching `lib/ai/schemas.ts`. Invalid output is rejected before display.

Speech providers implement the interfaces in `lib/ai/providers.ts`. Never prefix secret values with `NEXT_PUBLIC_`. Use short timeouts, bounded retries, and a provider that returns model identifiers and timestamps where available.

## Deployment

This project is configured for OpenAI Sites with D1 (`DB`), R2 (`FILES`), and sign-in. Publish through Sites so the platform provisions bindings, applies the saved migration, and injects hosted secrets. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin for social metadata.

## Current limitations

- The bundled evaluator is deterministic and demonstrates the complete feedback contract; production-quality speech transcription and acoustic pronunciation evidence require configured external providers.
- The seeded bank uses scalable original templates and meets required counts, but a human assessment editor should perform final item-by-item review before high-stakes learner use.
- The live TOEFL is adaptive; exact item counts, branching rules, and timing may change. Blueprints are configurable and should be reviewed against authoritative updates before each release.
- Local rate limiting is isolate-local. A production deployment with high traffic should use a durable distributed rate-limit store.
- The strict simulator includes its core restrictions and autosave pattern; formal accessibility-accommodation approval workflows require organization-specific policy integration.
