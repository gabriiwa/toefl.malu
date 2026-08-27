import { z } from 'zod';

const confidenceRange = z.object({ minimum: z.number().int().min(0).max(30), maximum: z.number().int().min(0).max(30) })
  .refine((range) => range.minimum <= range.maximum, 'Confidence minimum must not exceed maximum');
const dimensionScores = z.record(z.string(), z.number().min(0).max(5));

export const speakingEvaluationSchema = z.object({
  estimatedSectionScore: z.number().min(0).max(30), confidenceRange, dimensionScores,
  transcript: z.string(), timestampedEvidence: z.array(z.object({ startMs: z.number().nonnegative(), endMs: z.number().nonnegative(), evidence: z.string() })).optional(),
  strengths: z.array(z.string()).min(1), priorityImprovements: z.array(z.string()).min(1), correctedPhrases: z.array(z.object({ original: z.string(), corrected: z.string(), reason: z.string() })),
  sampleImprovedResponse: z.string(), followUpDrill: z.object({ title: z.string(), instruction: z.string(), durationMinutes: z.number().positive().max(15) }),
  disclaimer: z.literal('Unofficial estimate — not produced, reviewed, or endorsed by ETS.'),
});

export const writingEvaluationSchema = z.object({
  estimatedSectionScore: z.number().min(0).max(30), confidenceRange, dimensionScores,
  rubricEvidence: z.array(z.object({ dimension: z.string(), evidence: z.string(), impact: z.string() })),
  sentenceCorrections: z.array(z.object({ original: z.string(), corrected: z.string(), explanation: z.string() })),
  repeatedPatterns: z.array(z.string()), revisedVersion: z.string(), highScoringSample: z.string(),
  followUpExercises: z.array(z.object({ title: z.string(), instruction: z.string() })).length(2),
  disclaimer: z.literal('Unofficial estimate — not produced, reviewed, or endorsed by ETS.'),
});

export type SpeakingEvaluation = z.infer<typeof speakingEvaluationSchema>;
export type WritingEvaluation = z.infer<typeof writingEvaluationSchema>;
