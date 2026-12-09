import { Router } from 'express';
import { TOKEN_COSTS } from '../config/constants.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { requireTokens } from '../middleware/requireTokens.js';
import { uploadSinglePdf, verifyPdfMagicBytes } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { analyzeBodySchema, idParamSchema, coverLetterBodySchema } from '../validators/requestSchemas.js';
import {
  createAnalysis,
  getAnalysis,
  getMyAnalyses,
  deleteAnalysis,
  createCoverLetter,
} from '../controllers/analyzeController.js';

const router = Router();

router.get('/', getMyAnalyses);
router.get('/:id', validate(idParamSchema, 'params'), getAnalysis);
router.delete('/:id', validate(idParamSchema, 'params'), deleteAnalysis);
router.post(
  '/:id/cover-letter',
  aiLimiter,
  validate(idParamSchema, 'params'),
  validate(coverLetterBodySchema, 'body'),
  requireTokens(TOKEN_COSTS.COVER_LETTER_COST),
  createCoverLetter
);
router.post(
  '/',
  aiLimiter,
  uploadSinglePdf,
  verifyPdfMagicBytes,
  validate(analyzeBodySchema, 'body'),
  requireTokens(TOKEN_COSTS.ANALYSIS_COST),
  createAnalysis
);

export default router;
