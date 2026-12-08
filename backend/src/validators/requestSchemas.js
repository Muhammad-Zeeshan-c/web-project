import { z } from 'zod';
import { INTERVIEW_LIMITS, INTERVIEW_MODES, ANSWER_MODES, UPLOAD_LIMITS } from '../config/constants.js';

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid resource ID');

export const idParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const analyzeBodySchema = z
  .object({
    jobDescription: z
      .string()
      .max(UPLOAD_LIMITS.MAX_JD_TEXT_CHARS, 'Job description is too long')
      .optional()
      .default(''),
  })
  .strict();

export const startInterviewBodySchema = z
  .object({
    analysisId: objectIdSchema.optional(),
    jobDescription: z
      .string()
      .max(UPLOAD_LIMITS.MAX_JD_TEXT_CHARS, 'Job description is too long')
      .optional()
      .default(''),
    position: z.string().trim().min(2, 'Position is required').max(120),
    mode: z.enum(INTERVIEW_MODES),
    count: z.coerce
      .number()
      .int()
      .min(INTERVIEW_LIMITS.MIN_QUESTIONS)
      .max(INTERVIEW_LIMITS.MAX_QUESTIONS),
  })
  .strict();

export const submitAnswerBodySchema = z
  .object({
    questionNo: z.coerce.number().int().min(1).max(INTERVIEW_LIMITS.MAX_QUESTIONS),
    answerMode: z.enum(ANSWER_MODES),
    answerText: z
      .string()
      .trim()
      .min(1, 'Answer cannot be empty')
      .max(UPLOAD_LIMITS.MAX_ANSWER_TEXT_CHARS, 'Answer is too long'),
  })
  .strict();

export const skipQuestionBodySchema = z
  .object({
    questionNo: z.coerce.number().int().min(1).max(INTERVIEW_LIMITS.MAX_QUESTIONS),
  })
  .strict();

export const historyQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    type: z.enum(['all', 'interviews', 'analyses']).default('all'),
  })
  .strict();
