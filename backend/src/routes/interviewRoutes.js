import { Router } from 'express';
import { TOKEN_COSTS } from '../config/constants.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { requireTokens } from '../middleware/requireTokens.js';
import { uploadSinglePdf, verifyPdfMagicBytes } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  idParamSchema,
  startInterviewBodySchema,
  submitAnswerBodySchema,
  skipQuestionBodySchema,
} from '../validators/requestSchemas.js';
import {
  startInterview,
  getInterview,
  postAnswer,
  postSkip,
  postFinish,
} from '../controllers/interviewController.js';

const router = Router();

router.post(
  '/start',
  aiLimiter,
  uploadSinglePdf,
  verifyPdfMagicBytes,
  validate(startInterviewBodySchema, 'body'),
  requireTokens((req) => Number(req.body.count) * TOKEN_COSTS.INTERVIEW_QUESTION_COST),
  startInterview
);

router.get('/:id', validate(idParamSchema, 'params'), getInterview);
router.post('/:id/answer', aiLimiter, validate(idParamSchema, 'params'), validate(submitAnswerBodySchema, 'body'), postAnswer);
router.post('/:id/skip', validate(idParamSchema, 'params'), validate(skipQuestionBodySchema, 'body'), postSkip);
router.post('/:id/finish', validate(idParamSchema, 'params'), postFinish);

export default router;
