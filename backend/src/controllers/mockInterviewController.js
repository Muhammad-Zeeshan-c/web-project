import { asyncHandler } from '../utils/asyncHandler.js';
import { startMockInterview, submitMockStep } from '../services/mockInterviewService.js';

export const startMock = asyncHandler(async (req, res) => {
  const data = await startMockInterview({
    userId: req.user.id,
    file: req.file,
    analysisId: req.body.analysisId,
    jobDescription: req.body.jobDescription,
    position: req.body.position,
    mode: req.body.mode,
  });

  res.status(201).json({
    success: true,
    data,
  });
});

export const nextMockStep = asyncHandler(async (req, res) => {
  const data = await submitMockStep({
    userId: req.user.id,
    sessionId: req.params.id,
    questionNo: req.body.questionNo,
    answerMode: req.body.answerMode,
    answerText: req.body.answerText,
    timedOut: req.body.timedOut,
    skipped: req.body.skipped,
  });

  res.json({
    success: true,
    data,
  });
});
