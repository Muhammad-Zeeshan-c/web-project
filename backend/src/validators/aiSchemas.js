import { z } from 'zod';

const lowerEnum = (values, fallback) =>
  z.preprocess(
    (v) => {
      if (typeof v !== 'string') return fallback;
      const lower = v.toLowerCase().trim();
      return values.includes(lower) ? lower : fallback;
    },
    z.enum(values)
  );

const clampedScore100 = z.preprocess(
  (v) => {
    const n = Number(v);
    if (Number.isNaN(n)) return 0;
    return Math.max(0, Math.min(100, Math.round(n)));
  },
  z.number().min(0).max(100)
);

const clampedScore10 = z.preprocess(
  (v) => {
    const n = Number(v);
    if (Number.isNaN(n)) return 0;
    return Math.max(0, Math.min(10, Number(n.toFixed(1))));
  },
  z.number().min(0).max(10)
);

export const atsAnalysisSchema = z.object({
  atsScore: clampedScore100,
  summary: z.string().min(5),
  detectedRole: z.string().default('Software Engineer'),
  detectedSkills: z.array(z.string()).default([]),
  strongPoints: z.array(z.string()).min(1),
  missingKeywords: z
    .array(
      z.object({
        keyword: z.string().min(1),
        priority: lowerEnum(['high', 'medium', 'low'], 'medium'),
        context: z.string().default(''),
      })
    )
    .default([]),
  formattingIssues: z
    .array(
      z.object({
        severity: lowerEnum(['error', 'warning', 'info'], 'warning'),
        title: z.string().min(1),
        description: z.string().min(1),
        section: z.string().default('General'),
      })
    )
    .default([]),
  complianceIssues: z
    .array(
      z.object({
        severity: lowerEnum(['error', 'warning', 'info'], 'warning'),
        title: z.string().min(1),
        description: z.string().min(1),
      })
    )
    .default([]),
  improvements: z
    .array(
      z.object({
        priority: lowerEnum(['high', 'medium', 'low'], 'medium'),
        title: z.string().min(1),
        action: z.string().min(1),
      })
    )
    .min(1),
});

export const generatedQuestionsSchema = z.preprocess(
  (v) => {
    const raw = Array.isArray(v) ? { questions: v } : v;
    if (raw && Array.isArray(raw.questions)) {
      return {
        ...raw,
        questions: raw.questions.map((q) =>
          q && typeof q === 'object'
            ? {
              ...q,
              text: q.text || q.question || '',
              rubric: typeof q.rubric === 'string' ? [q.rubric] : q.rubric,
            }
            : q
        ),
      };
    }
    return raw;
  },
  z.object({
    questions: z
      .array(
        z.object({
          text: z.string().min(8),
          category: z.string().min(1).default('General'),
          topic: z.string().min(1).default('General'),
          difficulty: lowerEnum(['easy', 'medium', 'hard'], 'medium'),
          rubric: z.array(z.string().min(1)).min(1),
          idealAnswerHint: z.string().default(''),
        })
      )
      .min(1),
  })
);

export const answerMarkingSchema = z.object({
  score: clampedScore10,
  feedback: z.string().min(5),
  strengths: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  idealAnswer: z.string().min(5),
  dimensionScores: z.object({
    clarity: clampedScore10,
    correctness: clampedScore10,
    completeness: clampedScore10,
    relevance: clampedScore10,
    communication: clampedScore10,
  }),
});

export const batchAnswerMarkingSchema = z.object({
  evaluations: z
    .array(
      z.object({
        no: z.coerce.number().int().min(1),
        score: clampedScore10,
        feedback: z.string().min(5),
        strengths: z.array(z.string()).default([]),
        improvements: z.array(z.string()).default([]),
        idealAnswer: z.string().min(5),
        dimensionScores: z.object({
          clarity: clampedScore10,
          correctness: clampedScore10,
          completeness: clampedScore10,
          relevance: clampedScore10,
          communication: clampedScore10,
        }),
      })
    )
    .min(1),
});

export const sessionSummarySchema = z.object({
  summary: z.string().min(5),
  strengths: z.array(z.string()).min(1),
  weaknesses: z.array(z.string()).default([]),
  nextSteps: z.array(z.string()).min(1),
  memorySummary: z.string().max(600).default(''),
});

export const coverLetterSchema = z.object({
  candidateDetails: z.object({
    name: z.string().default('Candidate Name'),
    address: z.string().default(''),
    phone: z.string().default(''),
    email: z.string().default(''),
  }),
  employerDetails: z.object({
    companyName: z.string().default('Hiring Company'),
    recruiterTitle: z.string().default('Hiring Manager'),
    address: z.string().default(''),
    contact: z.string().default(''),
  }),
  date: z.string().default(''),
  salutation: z.string().default('Dear Hiring Manager,'),
  subjectLine: z.string().min(3),
  paragraph1Reason: z.string().min(15),
  paragraph2Interest: z.string().min(15),
  paragraph3Persuasion: z.string().min(15),
  paragraph4Closing: z.string().min(15),
  signOff: z.string().default('Kind Regards,'),
});

export const mockFirstQuestionSchema = z.object({
  text: z.string().min(8),
  category: z.string().min(1).default('General'),
  topic: z.string().min(1).default('General'),
  difficulty: lowerEnum(['easy', 'medium', 'hard'], 'medium'),
  timeLimitSeconds: z.preprocess(
    (v) => Math.max(45, Math.min(240, Math.round(Number(v) || 90))),
    z.number().int().min(45).max(240)
  ),
  rubric: z.preprocess(
    (v) => (typeof v === 'string' ? [v] : v),
    z.array(z.string().min(1)).min(1)
  ),
  idealAnswerHint: z.string().default(''),
});

export const mockEvaluateAndNextSchema = z.object({
  evaluation: z.object({
    score: clampedScore10,
    feedback: z.string().min(5),
    strengths: z.array(z.string()).default([]),
    improvements: z.array(z.string()).default([]),
    idealAnswer: z.string().min(5),
    dimensionScores: z.object({
      clarity: clampedScore10,
      correctness: clampedScore10,
      completeness: clampedScore10,
      relevance: clampedScore10,
      communication: clampedScore10,
    }),
  }),
  action: lowerEnum(['follow_up', 'next_question', 'end_interview'], 'next_question'),
  reason: z.string().default(''),
  nextQuestion: mockFirstQuestionSchema.nullable().optional(),
});
