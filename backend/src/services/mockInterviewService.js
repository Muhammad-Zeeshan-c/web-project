import { TOKEN_COSTS, INTERVIEW_LIMITS, UPLOAD_LIMITS } from '../config/constants.js';
import { User } from '../models/User.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { ApiError } from '../utils/ApiError.js';
import { extractTextFromPdf } from './pdfService.js';
import { deductTokens, refundTokens } from './tokenService.js';
import {
  buildMockFirstQuestionPrompt,
  buildMockEvaluateAndNextPrompt,
} from './promptService.js';
import { callJsonCompletion } from './aiService.js';
import {
  mockFirstQuestionSchema,
  mockEvaluateAndNextSchema,
} from '../validators/aiSchemas.js';
import { getPromptMemoryContext } from './memoryService.js';
import { finishSession } from './interviewService.js';
import { logger } from '../utils/logger.js';

export const startMockInterview = async ({
  userId,
  file,
  analysisId,
  jobDescription = '',
  position,
  mode,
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

  const costPerQ = TOKEN_COSTS.INTERVIEW_QUESTION_COST;
  const userDoc = await User.findById(userId).select('tokens').lean();
  const available = userDoc ? userDoc.tokens : 0;
  if (available < costPerQ) {
    throw new ApiError(402, `Insufficient tokens. At least ${costPerQ} tokens are required to start.`, {
      required: costPerQ,
      available,
    });
  }

  const trimmedJd = (jobDescription || '').trim().slice(0, UPLOAD_LIMITS.MAX_JD_TEXT_CHARS);
  const memoryContext = await getPromptMemoryContext(userId);

  const { systemPrompt, userPrompt } = buildMockFirstQuestionPrompt({
    cvText,
    jobDescription: trimmedJd,
    position,
    mode,
    memoryContext,
  });

  const q1 = await callJsonCompletion({
    systemPrompt,
    userPrompt,
    schema: mockFirstQuestionSchema,
    temperature: 0.35,
    maxTokens: 2500,
  });

  const tokensRemaining = await deductTokens({
    userId,
    amount: costPerQ,
    type: 'interview',
    note: `Mock interview Q1 (${mode}) for ${position}`,
  });

  try {
    const session = await InterviewSession.create({
      userId,
      analysisId: resolvedAnalysisId,
      cvText,
      jobDescription: trimmedJd,
      position,
      mode,
      sessionType: 'mock',
      totalQuestions: 1,
      tokensCharged: costPerQ,
      status: 'in_progress',
      questions: [
        {
          no: 1,
          text: q1.text,
          category: q1.category,
          topic: q1.topic || q1.category,
          difficulty: q1.difficulty,
          timeLimitSeconds: q1.timeLimitSeconds,
          isFollowUp: false,
          rubric: q1.rubric,
          idealAnswerHint: q1.idealAnswerHint || '',
        },
      ],
    });

    logger.info('mock_interview_started', {
      userId: userId.toString(),
      sessionId: session._id.toString(),
      mode,
    });

    return {
      sessionId: session._id.toString(),
      tokensRemaining,
    };
  } catch (err) {
    await refundTokens({
      userId,
      amount: costPerQ,
      note: 'Automatic refund: saving mock interview Q1 failed',
    });
    throw err;
  }
};

export const submitMockStep = async ({
  userId,
  sessionId,
  questionNo,
  answerMode = 'text',
  answerText = '',
  timedOut = false,
  skipped = false,
}) => {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw new ApiError(404, 'Interview session not found');
  }
  if (session.status !== 'in_progress') {
    throw new ApiError(400, 'This interview session is already completed.');
  }

  const question = session.questions.find((q) => q.no === questionNo);
  if (!question) {
    throw new ApiError(404, 'Question not found in this session');
  }
  if (question.answeredAt || question.skipped) {
    throw new ApiError(409, 'This question has already been answered or skipped.');
  }

  const cleanAnswer = (answerText || '').trim();
  const isSkippedOrEmpty = skipped || !cleanAnswer;
  const costPerQ = TOKEN_COSTS.INTERVIEW_QUESTION_COST;

  const userDoc = await User.findById(userId).select('tokens').lean();
  let tokensRemaining = userDoc ? userDoc.tokens : 0;
  const underMax = session.questions.length < INTERVIEW_LIMITS.MOCK_MAX_QUESTIONS;
  const canAskMore = underMax && tokensRemaining >= costPerQ;

  const memoryContext = await getPromptMemoryContext(userId);
  const { systemPrompt, userPrompt } = buildMockEvaluateAndNextPrompt({
    cvText: session.cvText,
    position: session.position,
    mode: session.mode,
    currentQuestion: question,
    answerText: cleanAnswer,
    timedOut,
    skipped: isSkippedOrEmpty,
    askedSoFar: session.questions,
    canAskMore,
    maxQuestions: INTERVIEW_LIMITS.MOCK_MAX_QUESTIONS,
    memoryContext,
  });

  const aiResult = await callJsonCompletion({
    systemPrompt,
    userPrompt,
    schema: mockEvaluateAndNextSchema,
    temperature: 0.3,
    maxTokens: 3500,
  });

  // Store evaluation for the current question
  question.answerMode = isSkippedOrEmpty ? null : answerMode;
  question.answerText = cleanAnswer;
  question.skipped = isSkippedOrEmpty;
  question.answeredAt = new Date();
  question.score = isSkippedOrEmpty ? 0 : aiResult.evaluation.score;
  question.dimensionScores = isSkippedOrEmpty
    ? { clarity: 0, correctness: 0, completeness: 0, relevance: 0, communication: 0 }
    : aiResult.evaluation.dimensionScores;
  question.feedback = aiResult.evaluation.feedback;
  question.strengths = aiResult.evaluation.strengths;
  question.improvements = aiResult.evaluation.improvements;
  question.idealAnswer = aiResult.evaluation.idealAnswer;

  let shouldEnd =
    aiResult.action === 'end_interview' || !aiResult.nextQuestion || !canAskMore;

  if (!shouldEnd) {
    try {
      tokensRemaining = await deductTokens({
        userId,
        amount: costPerQ,
        type: 'interview',
        refId: sessionId,
        note: `Mock interview Q${session.questions.length + 1} (${aiResult.action})`,
      });

      const nq = aiResult.nextQuestion;
      session.questions.push({
        no: session.questions.length + 1,
        text: nq.text,
        category: nq.category,
        topic: nq.topic || nq.category,
        difficulty: nq.difficulty,
        timeLimitSeconds: nq.timeLimitSeconds,
        isFollowUp: aiResult.action === 'follow_up',
        rubric: nq.rubric,
        idealAnswerHint: nq.idealAnswerHint || '',
      });
      session.totalQuestions = session.questions.length;
      session.tokensCharged += costPerQ;
    } catch (err) {
      // If tokens ran out (402), gracefully conclude the mock interview and generate report
      if (err.statusCode === 402) {
        shouldEnd = true;
      } else {
        throw err;
      }
    }
  }

  await session.save();

  if (shouldEnd) {
    const completedSession = await finishSession({ userId, sessionId });
    return {
      completed: true,
      tokensRemaining,
      session: completedSession,
    };
  }

  const nextQ = session.questions[session.questions.length - 1];
  return {
    completed: false,
    action: aiResult.action,
    reason: aiResult.reason,
    tokensRemaining,
    nextQuestion: {
      no: nextQ.no,
      text: nextQ.text,
      category: nextQ.category,
      topic: nextQ.topic,
      difficulty: nextQ.difficulty,
      timeLimitSeconds: nextQ.timeLimitSeconds,
      isFollowUp: nextQ.isFollowUp,
    },
  };
};
