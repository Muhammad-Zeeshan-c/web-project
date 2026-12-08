import { Router } from 'express';
import { TOKEN_COSTS } from '../config/constants.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { requireTokens } from '../middleware/requireTokens.js';
import { uploadSinglePdf, verifyPdfMagicBytes } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { analyzeBodySchema, idParamSchema } from '../validators/requestSchemas.js';
import { createAnalysis, getAnalysis, getMyAnalyses } from '../controllers/analyzeController.js';

const router = Router();

router.get('/', getMyAnalyses);
router.get('/:id', validate(idParamSchema, 'params'), getAnalysis);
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
