import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { historyQuerySchema } from '../validators/requestSchemas.js';
import { getHistory } from '../controllers/historyController.js';

const router = Router();

router.get('/', validate(historyQuerySchema, 'query'), getHistory);

export default router;
