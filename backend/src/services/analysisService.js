import { TOKEN_COSTS, UPLOAD_LIMITS } from '../config/constants.js';
import { User } from '../models/User.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { ApiError } from '../utils/ApiError.js';
import { extractTextFromPdf } from './pdfService.js';
import { deductTokens, refundTokens } from './tokenService.js';
import { buildAtsAnalysisPrompt, buildCoverLetterPrompt } from './promptService.js';
import { callJsonCompletion } from './aiService.js';
import { atsAnalysisSchema, coverLetterSchema } from '../validators/aiSchemas.js';
import { logger } from '../utils/logger.js';

export const runAtsAnalysis = async ({ userId, file, jobDescription = '' }) => {
  if (!file) {
    throw new ApiError(400, 'Please upload a PDF resume.');
  }

  // Extract & validate PDF text BEFORE running AI or charging tokens
  const parsedText = await extractTextFromPdf(file.buffer);
  const trimmedJd = (jobDescription || '').trim().slice(0, UPLOAD_LIMITS.MAX_JD_TEXT_CHARS);

  const cost = TOKEN_COSTS.ANALYSIS_COST;
  const userDoc = await User.findById(userId).select('tokens').lean();
  const available = userDoc ? userDoc.tokens : 0;
  if (available < cost) {
    throw new ApiError(402, `Insufficient tokens. Required ${cost}, available ${available}.`, {
      required: cost,
      available,
    });
  }

  // Generate AI analysis BEFORE deducting tokens so failed/timed-out AI calls never charge the user
  const { systemPrompt, userPrompt } = buildAtsAnalysisPrompt({
    cvText: parsedText,
    jobDescription: trimmedJd,
  });

  const aiResult = await callJsonCompletion({
    systemPrompt,
    userPrompt,
    schema: atsAnalysisSchema,
    temperature: 0.2,
  });

  // Atomically deduct tokens only after AI response is ready
  const balanceAfter = await deductTokens({
    userId,
    amount: cost,
    type: 'analysis',
    note: `ATS analysis for ${file.originalname || 'resume.pdf'}`,
  });

  try {
    const doc = await ResumeAnalysis.create({
      userId,
      fileName: (file.originalname || 'resume.pdf').slice(0, 180),
      parsedText,
      jobDescription: trimmedJd,
      tokensCharged: cost,
      result: aiResult,
    });

    logger.info('ats_analysis_created', {
      userId: userId.toString(),
      analysisId: doc._id.toString(),
      score: aiResult.atsScore,
    });

    return {
      analysis: {
        id: doc._id.toString(),
        fileName: doc.fileName,
        jobDescription: doc.jobDescription,
        tokensCharged: doc.tokensCharged,
        result: doc.result,
        createdAt: doc.createdAt,
      },
      tokensRemaining: balanceAfter,
    };
  } catch (err) {
    await refundTokens({
      userId,
      amount: cost,
      note: 'Automatic refund: saving ATS analysis failed',
    });
    throw err;
  }
};

export const getAnalysisById = async ({ userId, analysisId }) => {
  const doc = await ResumeAnalysis.findOne({ _id: analysisId, userId })
    .select('-parsedText')
    .lean();

  if (!doc) {
    throw new ApiError(404, 'Analysis not found');
  }

  return {
    id: doc._id.toString(),
    fileName: doc.fileName,
    jobDescription: doc.jobDescription,
    tokensCharged: doc.tokensCharged,
    result: doc.result,
    createdAt: doc.createdAt,
  };
};

export const listUserAnalyses = async ({ userId, limit = 20 }) => {
  const docs = await ResumeAnalysis.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('fileName result.atsScore result.detectedRole createdAt')
    .lean();

  return docs.map((d) => ({
    id: d._id.toString(),
    fileName: d.fileName,
    atsScore: d.result?.atsScore ?? 0,
    detectedRole: d.result?.detectedRole || '',
    createdAt: d.createdAt,
  }));
};

export const deleteAnalysisById = async ({ userId, analysisId }) => {
  const deleted = await ResumeAnalysis.findOneAndDelete({ _id: analysisId, userId }).lean();
  if (!deleted) {
    throw new ApiError(404, 'Analysis not found');
  }
  logger.info('ats_analysis_deleted', { userId: userId.toString(), analysisId });
  return { id: analysisId, deleted: true };
};

export const generateCoverLetterForAnalysis = async ({ userId, analysisId, params }) => {
  const analysis = await ResumeAnalysis.findOne({ _id: analysisId, userId }).lean();
  if (!analysis) {
    throw new ApiError(404, 'Analysis not found');
  }

  const cost = TOKEN_COSTS.COVER_LETTER_COST;
  const userDoc = await User.findById(userId).select('tokens name email').lean();
  const available = userDoc ? userDoc.tokens : 0;
  if (available < cost) {
    throw new ApiError(402, `Insufficient tokens. Required ${cost}, available ${available}.`, {
      required: cost,
      available,
    });
  }

  const { systemPrompt, userPrompt } = buildCoverLetterPrompt({
    cvText: analysis.parsedText,
    jobDescription: params.jobDescription || analysis.jobDescription || '',
    jobTitle: params.jobTitle,
    jobId: params.jobId,
    companyName: params.companyName,
    recruiterTitle: params.recruiterTitle,
    employerAddress: params.employerAddress,
    employerContact: params.employerContact,
    candidateName: params.candidateName || userDoc?.name || '',
    candidateAddress: params.candidateAddress,
    candidatePhone: params.candidatePhone,
    candidateEmail: params.candidateEmail || userDoc?.email || '',
    tone: params.tone,
  });

  const coverLetter = await callJsonCompletion({
    systemPrompt,
    userPrompt,
    schema: coverLetterSchema,
    temperature: 0.3,
    maxTokens: 3000,
  });

  const tokensRemaining = await deductTokens({
    userId,
    amount: cost,
    type: 'cover_letter',
    refId: analysisId,
    note: `Cover letter for ${params.jobTitle} at ${params.companyName}`,
  });

  logger.info('cover_letter_generated', {
    userId: userId.toString(),
    analysisId,
  });

  return { coverLetter, tokensRemaining };
};
