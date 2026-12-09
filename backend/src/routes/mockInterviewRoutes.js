import { Router } from 'express';
import { TOKEN_COSTS } from '../config/constants.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { requireTokens } from '../middleware/requireTokens.js';
import { uploadSinglePdf, verifyPdfMagicBytes } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  idParamSchema,
  startMockBodySchema,
  mockStepBodySchema,
} from '../validators/requestSchemas.js';
import { startMock, nextMockStep } from '../controllers/mockInterviewController.js';

const router = Router();

router.post(
  '/start',
  aiLimiter,
  uploadSinglePdf,
  verifyPdfMagicBytes,
  validate(startMockBodySchema, 'body'),
  requireTokens(TOKEN_COSTS.INTERVIEW_QUESTION_COST),
  startMock
);

router.post(
  '/:id/next',
  aiLimiter,
  validate(idParamSchema, 'params'),
  validate(mockStepBodySchema, 'body'),
  nextMockStep
);

export default router;
