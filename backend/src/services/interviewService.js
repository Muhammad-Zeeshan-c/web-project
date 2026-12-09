import { TOKEN_COSTS, UPLOAD_LIMITS } from '../config/constants.js';
import { User } from '../models/User.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { UserMemory } from '../models/UserMemory.js';
import { ApiError } from '../utils/ApiError.js';
import { extractTextFromPdf } from './pdfService.js';
import { deductTokens, refundTokens } from './tokenService.js';
import {
  buildInterviewQuestionsPrompt,
  buildBatchAnswerMarkingPrompt,
  buildSessionSummaryPrompt,
} from './promptService.js';
import { callJsonCompletion } from './aiService.js';
import {
  generatedQuestionsSchema,
  batchAnswerMarkingSchema,
  sessionSummarySchema,
} from '../validators/aiSchemas.js';
import {
  getPromptMemoryContext,
  filterDuplicateQuestions,
  updateMemoryAfterSession,
} from './memoryService.js';
import { logger } from '../utils/logger.js';

const sanitizeSessionForClient = (session) => {
  const isCompleted = session.status === 'completed';

  const questions = (session.questions || []).map((q) => {
    const isAnsweredOrSkipped = Boolean(q.answeredAt) || Boolean(q.skipped);
    const base = {
      no: q.no,
      text: q.text,
      category: q.category,
      topic: q.topic,
      difficulty: q.difficulty,
      timeLimitSeconds: q.timeLimitSeconds || 90,
      isFollowUp: Boolean(q.isFollowUp),
      answerMode: q.answerMode,
      answerText: q.answerText,
      skipped: q.skipped,
      answeredAt: q.answeredAt,
    };

    if (isCompleted || isAnsweredOrSkipped) {
      return {
        ...base,
        score: q.score,
        dimensionScores: q.dimensionScores,
        feedback: q.feedback,
        strengths: q.strengths,
        improvements: q.improvements,
        idealAnswer: q.idealAnswer,
        ...(isCompleted ? { rubric: q.rubric } : {}),
      };
    }

    return base;
  });

  return {
    id: session._id.toString(),
    analysisId: session.analysisId ? session.analysisId.toString() : null,
    position: session.position,
    mode: session.mode,
    sessionType: session.sessionType || 'standard',
    totalQuestions: session.totalQuestions,
    tokensCharged: session.tokensCharged,
    status: session.status,
    questions,
    overall: isCompleted ? session.overall : null,
    createdAt: session.createdAt,
    completedAt: session.completedAt,
  };
};

export const startInterviewSession = async ({
  userId,
  file,
  analysisId,
  jobDescription = '',
  position,
  mode,
  count,
}) => {
  let cvText = '';
  let resolvedAnalysisId = null;

  if (analysisId) {
    const analysis = await ResumeAnalysis.findOne({ _id: analysisId, userId }).lean();
    if (!analysis) {
      throw new ApiError(404, 'Referenced resume analysis not found');
    }
    cvText = analysis.parsedText;
    resolvedAnalysisId = analysis._id;
  } else if (file) {
    cvText = await extractTextFromPdf(file.buffer);
  } else {
    throw new ApiError(400, 'Please upload a PDF resume or select an existing analysis.');
  }

  const trimmedJd = (jobDescription || '').trim().slice(0, UPLOAD_LIMITS.MAX_JD_TEXT_CHARS);
  const cost = count * TOKEN_COSTS.INTERVIEW_QUESTION_COST;

  const userDoc = await User.findById(userId).select('tokens').lean();
  const available = userDoc ? userDoc.tokens : 0;
  if (available < cost) {
    throw new ApiError(402, `Insufficient tokens. Required ${cost}, available ${available}.`, {
      required: cost,
      available,
    });
  }

  const memoryContext = await getPromptMemoryContext(userId);

  const { systemPrompt, userPrompt } = buildInterviewQuestionsPrompt({
    cvText,
    jobDescription: trimmedJd,
    position,
    mode,
    count,
    memoryContext,
  });

  const firstPass = await callJsonCompletion({
    systemPrompt,
    userPrompt,
    schema: generatedQuestionsSchema,
    temperature: 0.35,
    maxTokens: 6000,
  });

  let { unique, duplicateCount } = filterDuplicateQuestions(firstPass.questions, memoryContext);

  // Regenerate duplicate questions once if needed
  if (duplicateCount > 0 && unique.length < count) {
    const needed = Math.max(1, count - unique.length);
    const extraExcluded = [
      ...memoryContext.excludedQuestions,
      ...unique.map((q) => q.text),
    ];
    const regenPrompts = buildInterviewQuestionsPrompt({
      cvText,
      jobDescription: trimmedJd,
      position,
      mode,
      count: needed,
      memoryContext: {
        ...memoryContext,
        excludedQuestions: extraExcluded.slice(-50),
      },
    });

    try {
      const secondPass = await callJsonCompletion({
        systemPrompt: regenPrompts.systemPrompt,
        userPrompt: regenPrompts.userPrompt,
        schema: generatedQuestionsSchema,
        temperature: 0.45,
        maxTokens: 4000,
      });
      const filteredSecond = filterDuplicateQuestions(secondPass.questions, {
        ...memoryContext,
        excludedHashes: new Set(memoryContext.excludedHashes),
        excludedNormalized: new Set(memoryContext.excludedNormalized),
      });
      unique = [...unique, ...filteredSecond.unique];
    } catch {
      if (unique.length === 0) {
        unique = firstPass.questions;
      }
    }
  }

  const finalQuestions = unique.slice(0, count).map((q, idx) => ({
    no: idx + 1,
    text: q.text,
    category: q.category,
    topic: q.topic || q.category,
    difficulty: q.difficulty,
    rubric: q.rubric,
    idealAnswerHint: q.idealAnswerHint || '',
  }));

  if (finalQuestions.length === 0) {
    throw new ApiError(502, 'Could not generate interview questions. No tokens were charged.');
  }

  // Atomically deduct tokens ONLY after questions are generated and ready for the user
  const balanceAfter = await deductTokens({
    userId,
    amount: cost,
    type: 'interview',
    note: `Mock interview (${count} ${mode} questions) for ${position}`,
  });

  try {
    const session = await InterviewSession.create({
      userId,
      analysisId: resolvedAnalysisId,
      cvText,
      jobDescription: trimmedJd,
      position,
      mode,
      totalQuestions: finalQuestions.length,
      tokensCharged: cost,
      status: 'in_progress',
      questions: finalQuestions,
    });

    logger.info('interview_session_started', {
      userId: userId.toString(),
      sessionId: session._id.toString(),
      count: finalQuestions.length,
      mode,
    });

    return {
      sessionId: session._id.toString(),
      totalQuestions: finalQuestions.length,
      tokensRemaining: balanceAfter,
    };
  } catch (err) {
    await refundTokens({
      userId,
      amount: cost,
      note: 'Automatic refund: saving interview session failed',
    });
    throw err;
  }
};

export const getSessionById = async ({ userId, sessionId }) => {
  const session = await InterviewSession.findOne({ _id: sessionId, userId }).lean();
  if (!session) {
    throw new ApiError(404, 'Interview session not found');
  }
  return sanitizeSessionForClient(session);
};

export const submitAnswer = async ({ userId, sessionId, questionNo, answerMode, answerText }) => {
  const now = new Date();
  const updateRes = await InterviewSession.updateOne(
    {
      _id: sessionId,
      userId,
      status: 'in_progress',
      questions: {
        $elemMatch: { no: questionNo, answeredAt: null, skipped: false },
      },
    },
    {
      $set: {
        'questions.$.answerMode': answerMode,
        'questions.$.answerText': answerText,
        'questions.$.skipped': false,
        'questions.$.answeredAt': now,
      },
    }
  );

  if (updateRes.matchedCount === 0) {
    const existing = await InterviewSession.findOne({ _id: sessionId, userId })
      .select('status questions.no questions.answeredAt questions.skipped')
      .lean();
    if (!existing) throw new ApiError(404, 'Interview session not found');
    if (existing.status !== 'in_progress') {
      throw new ApiError(400, 'This interview session is already completed.');
    }
    const q = existing.questions.find((item) => item.no === questionNo);
    if (!q) throw new ApiError(404, 'Question not found in this session');
    throw new ApiError(409, 'This question has already been answered or skipped.');
  }

  logger.info('interview_answer_saved', {
    userId: userId.toString(),
    sessionId,
    questionNo,
    answerMode,
  });

  return {
    question: {
      no: questionNo,
      answerMode,
      answerText,
      skipped: false,
      answeredAt: now,
    },
  };
};

export const skipQuestion = async ({ userId, sessionId, questionNo }) => {
  const now = new Date();
  const updateRes = await InterviewSession.updateOne(
    {
      _id: sessionId,
      userId,
      status: 'in_progress',
      questions: {
        $elemMatch: { no: questionNo, answeredAt: null, skipped: false },
      },
    },
    {
      $set: {
        'questions.$.skipped': true,
        'questions.$.answeredAt': now,
        'questions.$.score': 0,
        'questions.$.feedback': 'Question was skipped.',
      },
    }
  );

  if (updateRes.matchedCount === 0) {
    const existing = await InterviewSession.findOne({ _id: sessionId, userId })
      .select('status questions.no questions.answeredAt questions.skipped')
      .lean();
    if (!existing) throw new ApiError(404, 'Interview session not found');
    if (existing.status !== 'in_progress') {
      throw new ApiError(400, 'This interview session is already completed.');
    }
    const q = existing.questions.find((item) => item.no === questionNo);
    if (!q) throw new ApiError(404, 'Question not found in this session');
    throw new ApiError(409, 'This question has already been answered or skipped.');
  }

  return {
    questionNo,
    skipped: true,
  };
};

export const finishSession = async ({ userId, sessionId }) => {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw new ApiError(404, 'Interview session not found');
  }

  if (session.status === 'completed') {
    return sanitizeSessionForClient(session.toObject());
  }

  // Mark any remaining unanswered questions as skipped so totals stay consistent
  for (const q of session.questions) {
    if (!q.answeredAt && !q.skipped) {
      q.skipped = true;
      q.answeredAt = new Date();
      q.score = 0;
      q.feedback = 'Question was skipped.';
      q.idealAnswer = q.idealAnswerHint || 'Review the core concepts for this topic.';
    }
  }

  // Batch-evaluate all answered (non-skipped) questions that haven't been scored yet
  const toEvaluate = session.questions.filter((q) => !q.skipped && q.score === null);
  const BATCH_SIZE = 8;
  for (let i = 0; i < toEvaluate.length; i += BATCH_SIZE) {
    const chunk = toEvaluate.slice(i, i + BATCH_SIZE);
    const { systemPrompt, userPrompt } = buildBatchAnswerMarkingPrompt({
      position: session.position,
      mode: session.mode,
      items: chunk,
    });

    const batchResult = await callJsonCompletion({
      systemPrompt,
      userPrompt,
      schema: batchAnswerMarkingSchema,
      temperature: 0.2,
      maxTokens: 6500,
    });

    const evalMap = new Map(batchResult.evaluations.map((ev) => [ev.no, ev]));
    for (const q of chunk) {
      const ev = evalMap.get(q.no);
      if (ev) {
        q.score = ev.score;
        q.dimensionScores = ev.dimensionScores;
        q.feedback = ev.feedback;
        q.strengths = ev.strengths;
        q.improvements = ev.improvements;
        q.idealAnswer = ev.idealAnswer;
      } else {
        q.score = 5;
        q.dimensionScores = {
          clarity: 5,
          correctness: 5,
          completeness: 5,
          relevance: 5,
          communication: 5,
        };
        q.feedback = 'Answer recorded.';
        q.idealAnswer = q.idealAnswerHint || 'Review key rubric points for this question.';
      }
    }
  }

  const total = session.questions.length || 1;
  const totalScore100 = session.questions.reduce((sum, q) => sum + (q.score ?? 0) * 10, 0);
  const overallScore = Math.round(totalScore100 / total);

  // Dimension averages across answered (non-skipped) questions
  const answered = session.questions.filter((q) => !q.skipped);
  const dimCount = answered.length || 1;
  const dims = ['clarity', 'correctness', 'completeness', 'relevance', 'communication'];
  const dimensionAverages = {};
  for (const d of dims) {
    const sum = answered.reduce((acc, q) => acc + (q.dimensionScores?.[d] ?? 0), 0);
    dimensionAverages[d] = Number((sum / dimCount).toFixed(1));
  }

  // Category averages (0-100 scale for charts)
  const catMap = new Map();
  for (const q of session.questions) {
    const cat = q.category || 'General';
    const cur = catMap.get(cat) || { sum: 0, count: 0 };
    catMap.set(cat, { sum: cur.sum + (q.score ?? 0) * 10, count: cur.count + 1 });
  }
  const categoryAverages = Array.from(catMap.entries()).map(([category, v]) => ({
    category,
    averageScore: Math.round(v.sum / v.count),
    count: v.count,
  }));

  const existingMemory = await UserMemory.findOne({ userId }).select('memorySummary').lean();

  let aiSummary;
  try {
    const { systemPrompt, userPrompt } = buildSessionSummaryPrompt({
      position: session.position,
      mode: session.mode,
      overallScore,
      questions: session.questions,
      previousSummary: existingMemory?.memorySummary || '',
    });
    aiSummary = await callJsonCompletion({
      systemPrompt,
      userPrompt,
      schema: sessionSummarySchema,
      temperature: 0.25,
      maxTokens: 1500,
    });
  } catch {
    aiSummary = {
      summary: `Completed ${session.mode} interview for ${session.position} with an overall score of ${overallScore}/100.`,
      strengths: ['Completed the mock interview session'],
      weaknesses: answered.length < session.questions.length ? ['Some questions were skipped'] : [],
      nextSteps: ['Review the per-question feedback and ideal answers below'],
      memorySummary: `Practiced ${session.position} (${session.mode}), scored ${overallScore}/100.`,
    };
  }

  session.overall = {
    score: overallScore,
    summary: aiSummary.summary,
    strengths: aiSummary.strengths,
    weaknesses: aiSummary.weaknesses,
    nextSteps: aiSummary.nextSteps,
    dimensionAverages,
    categoryAverages,
  };
  session.status = 'completed';
  session.completedAt = new Date();

  await session.save();
  await updateMemoryAfterSession({
    userId,
    session,
    memorySummary: aiSummary.memorySummary,
  });

  logger.info('interview_session_completed', {
    userId: userId.toString(),
    sessionId,
    overallScore,
  });

  return sanitizeSessionForClient(session.toObject());
};
