import { asyncHandler } from '../utils/asyncHandler.js';
import {
  startInterviewSession,
  getSessionById,
  submitAnswer,
  skipQuestion,
  finishSession,
} from '../services/interviewService.js';

export const startInterview = asyncHandler(async (req, res) => {
  const data = await startInterviewSession({
    userId: req.user.id,
    file: req.file,
    analysisId: req.body.analysisId,
    jobDescription: req.body.jobDescription,
    position: req.body.position,
    mode: req.body.mode,
    count: req.body.count,
  });

  res.status(201).json({
    success: true,
    data,
  });
});

export const getInterview = asyncHandler(async (req, res) => {
  const session = await getSessionById({
    userId: req.user.id,
    sessionId: req.params.id,
  });

  res.json({
    success: true,
    data: { session },
  });
});

export const postAnswer = asyncHandler(async (req, res) => {
  const data = await submitAnswer({
    userId: req.user.id,
    sessionId: req.params.id,
    questionNo: req.body.questionNo,
    answerMode: req.body.answerMode,
    answerText: req.body.answerText,
  });

  res.json({
    success: true,
    data,
  });
});

export const postSkip = asyncHandler(async (req, res) => {
  const data = await skipQuestion({
    userId: req.user.id,
    sessionId: req.params.id,
    questionNo: req.body.questionNo,
  });

  res.json({
    success: true,
    data,
  });
});

export const postFinish = asyncHandler(async (req, res) => {
  const session = await finishSession({
    userId: req.user.id,
    sessionId: req.params.id,
  });

  res.json({
    success: true,
    data: { session },
  });
});
