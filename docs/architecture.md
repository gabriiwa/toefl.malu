# Malu’s TOEFL Coach — architecture

## Proposed architecture

The product uses a Next.js-compatible App Router application compiled by Vinext for a Cloudflare Worker runtime. React client surfaces handle timers, MediaRecorder, text-to-speech, accessible charts, responsive navigation, and optimistic interaction. Route handlers own identity checks, validation, AI calls, rate limits, D1 writes, private R2 audio access, export, and deletion.

The service boundaries are intentionally interchangeable:

- `SpeechToTextProvider`: audio bytes → transcript and optional word timestamps.
- `TextToSpeechProvider`: original script → generated audio.
- `SpeakingEvaluator`: transcript, audio evidence, prompt, and rubric → validated speaking evaluation.
- `WritingEvaluator`: unmodified submitted response, prompt, and rubric → validated writing evaluation.
- `TutorProvider`: student context and sanitized message → constrained tutor reply.

All external secrets stay in the Worker environment. Provider responses are parsed through Zod before they can be displayed or persisted. The included deterministic evaluators make development and automated tests reproducible; a production provider can replace them without changing product surfaces.

```text
Browser
  ├─ Dashboard / lessons / practice / simulations
  ├─ MediaRecorder + Web Speech synthesis
  └─ Accessible Recharts analytics
        │ same-origin HTTPS
Worker route handlers
  ├─ ChatGPT sign-in identity headers
  ├─ Zod validation + authorization + rate limits
  ├─ Provider interfaces → external AI / speech service
  ├─ D1 relational data
  └─ R2 private audio objects
```

## Database model

The normalized D1 schema contains:

- Identity and planning: `users`, `student_profiles`, `study_goals`, `study_plans`, `settings`.
- Curriculum: `lessons`, `lesson_progress`, `questions` with stable keys and versions, `test_blueprints`.
- Assessment: `test_attempts`, `section_attempts`, `student_responses`, `ai_evaluations`.
- Speech: `audio_recordings`, `transcripts`; bytes live in R2 and only metadata lives in D1.
- Adaptation: `skill_mastery`, `mistake_notebook_entries`, `vocabulary_items`, `vocabulary_reviews`.
- Engagement: `tutor_conversations`, `study_sessions`.
- Privacy: `consent_records`, `deletion_records`.

Every user-owned record carries `user_id`; application reads and writes always derive this value from trusted server headers. Evaluation records keep the provider model identifier and rubric version for later audit or recalculation.

## Configurable January 2026 blueprint

`config/test-blueprints.ts` is the single source for section duration, approximate item ranges, task modules, difficulty mixes, replay limits, preparation time, and response time. It defines diagnostic, half-length, and full variants. The full blueprint represents:

| Section | Modules | Approx. items | Approx. time |
| --- | --- | ---: | ---: |
| Reading | Complete the Words; Read in Daily Life; Academic Passage | 50 | 30 min |
| Listening | Response; Conversation; Announcement; Academic Talk | 47 | 29 min |
| Writing | Build a Sentence; Email; Academic Discussion | 12 | 23 min |
| Speaking | Listen and Repeat; Interview | 11 | 8 min |

The simulator treats counts and timing as approximate and never embeds these values throughout UI logic.

## Page map

- Dashboard: score estimate, confidence, section scores, plan, focus area, diagnostic entry.
- Study Plan: adaptive weekly workload and reasoning.
- Learn: lesson library and complete lesson anatomy.
- Practice: objective adaptive question flow and longer writing evaluation.
- Mock Tests: mini, half, full, and strict testing surface.
- Speaking Studio: prompt playback, microphone test, live input level, recording, replay, consent, upload, transcript, feedback.
- AI Tutor: context-aware constrained coaching; locked during tests.
- Mistake Notebook: categorized errors, spaced review, and practice launch.
- Progress: total, section, accuracy, readiness, consistency, and time analytics.
- Settings: goal, language, accessibility, export, recording/account deletion.
- Onboarding and Diagnostic: three-step intake and four-skill baseline.

## Main journeys

1. Sign in → onboarding → diagnostic → approximate baseline → personalized plan.
2. Dashboard → today’s session → lesson → guided practice → mastery check.
3. Practice filter → answer → post-submission rationale → notebook → spaced review.
4. Speaking Studio → explicit consent → microphone test → record → replay → transcript → validated feedback → targeted drill.
5. Writing prompt → autosave → submit unchanged response → validated evaluation and follow-ups.
6. Strict test → autosave and countdown → submit → unofficial section and total report.
7. Settings → export data or permanently delete recordings and account data.

## External services

Production needs HTTPS providers for speech-to-text, text-to-speech, speaking/writing evaluation, and tutoring. They should support request timeouts, retryable errors, JSON-only structured output, model/version reporting, and regional data controls. R2 stores audio privately; generated URLs route back through an ownership-checked handler.

## Phased implementation record

- Phase 1: sign-in integration, D1/R2 foundations, onboarding, diagnostic, dashboard, lessons, practice, score utilities.
- Phase 2: microphone permission flow, level meter, recording controls, secure upload, transcript/evaluation interfaces.
- Phase 3: writing feedback, tutor, mistake notebook, spaced repetition, adaptive weekly plan.
- Phase 4: strict simulations, analytics, seed scale, validator, tests, privacy controls, documentation, release polish.

## Security and reliability notes

Provider keys never enter client code. Audio accepts an allowlist of MIME types, a 12 MB maximum, and a two-minute duration cap. Audio fetch and deletion verify ownership. Expensive evaluations use per-user throttling. Tutor and feedback are unavailable in active tests. R2 objects are private and returned with `private, no-store`. Account deletion removes R2 objects before deleting the cascading user record and writes a non-identifying audit hash.
