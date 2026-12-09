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

export const coverLetterBodySchema = z
  .object({
    jobTitle: z.string().trim().min(2, 'Job title is required').max(120),
    jobId: z.string().trim().max(60).optional().default(''),
    companyName: z.string().trim().min(1, 'Company name is required').max(120),
    recruiterTitle: z.string().trim().max(120).optional().default('Hiring Manager'),
    employerAddress: z.string().trim().max(200).optional().default(''),
    employerContact: z.string().trim().max(120).optional().default(''),
    candidateName: z.string().trim().max(120).optional().default(''),
    candidateAddress: z.string().trim().max(200).optional().default(''),
    candidatePhone: z.string().trim().max(40).optional().default(''),
    candidateEmail: z.string().trim().max(120).optional().default(''),
    jobDescription: z.string().max(UPLOAD_LIMITS.MAX_JD_TEXT_CHARS).optional().default(''),
    tone: z.enum(['formal', 'friendly', 'confident']).optional().default('formal'),
  })
  .strict();

export const startMockBodySchema = z
  .object({
    analysisId: objectIdSchema.optional(),
    jobDescription: z
      .string()
      .max(UPLOAD_LIMITS.MAX_JD_TEXT_CHARS, 'Job description is too long')
      .optional()
      .default(''),
    position: z.string().trim().min(2, 'Position is required').max(120),
    mode: z.enum(INTERVIEW_MODES),
  })
  .strict();

export const mockStepBodySchema = z
  .object({
    questionNo: z.coerce.number().int().min(1).max(INTERVIEW_LIMITS.MOCK_MAX_QUESTIONS),
    answerMode: z.enum(ANSWER_MODES).optional().default('text'),
    answerText: z
      .string()
      .max(UPLOAD_LIMITS.MAX_ANSWER_TEXT_CHARS, 'Answer is too long')
      .optional()
      .default(''),
    timedOut: z.boolean().optional().default(false),
    skipped: z.boolean().optional().default(false),
  })
  .strict();

const JOB_STATUS_ENUM = [
  'applied',
  'interviewed',
  'offer_received',
  'accepted',
  'rejected',
  'not_interested',
];
const WORK_MODE_ENUM = ['remote', 'onsite', 'hybrid'];

export const createJobBodySchema = z
  .object({
    company: z.string().trim().min(1, 'Company is required').max(120),
    position: z.string().trim().min(1, 'Position is required').max(120),
    location: z.string().trim().max(120).optional().default(''),
    workMode: z.enum(WORK_MODE_ENUM).optional().default('onsite'),
    status: z.enum(JOB_STATUS_ENUM).optional().default('applied'),
    dateApplied: z.coerce.date().optional(),
    salary: z.string().trim().max(60).optional().default(''),
    note: z.string().trim().max(1000).optional().default(''),
  })
  .strict();

export const updateJobBodySchema = z
  .object({
    company: z.string().trim().min(1).max(120).optional(),
    position: z.string().trim().min(1).max(120).optional(),
    location: z.string().trim().max(120).optional(),
    workMode: z.enum(WORK_MODE_ENUM).optional(),
    status: z.enum(JOB_STATUS_ENUM).optional(),
    dateApplied: z.coerce.date().optional(),
    salary: z.string().trim().max(60).optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, 'At least one field is required');
