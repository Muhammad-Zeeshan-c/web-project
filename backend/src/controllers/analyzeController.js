import { asyncHandler } from '../utils/asyncHandler.js';
import {
  runAtsAnalysis,
  getAnalysisById,
  listUserAnalyses,
  deleteAnalysisById,
  generateCoverLetterForAnalysis,
} from '../services/analysisService.js';

export const createAnalysis = asyncHandler(async (req, res) => {
  const data = await runAtsAnalysis({
    userId: req.user.id,
    file: req.file,
    jobDescription: req.body.jobDescription,
  });

  res.status(201).json({
    success: true,
    data,
  });
});

export const getAnalysis = asyncHandler(async (req, res) => {
  const analysis = await getAnalysisById({
    userId: req.user.id,
    analysisId: req.params.id,
  });

  res.json({
    success: true,
    data: { analysis },
  });
});

export const getMyAnalyses = asyncHandler(async (req, res) => {
  const analyses = await listUserAnalyses({ userId: req.user.id });
  res.json({
    success: true,
    data: { analyses },
  });
});

export const deleteAnalysis = asyncHandler(async (req, res) => {
  const data = await deleteAnalysisById({
    userId: req.user.id,
    analysisId: req.params.id,
  });
  res.json({
    success: true,
    data,
  });
});

export const createCoverLetter = asyncHandler(async (req, res) => {
  const data = await generateCoverLetterForAnalysis({
    userId: req.user.id,
    analysisId: req.params.id,
    params: req.body,
  });
  res.json({
    success: true,
    data,
  });
});
