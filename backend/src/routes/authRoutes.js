import { Router } from 'express';
import { createOrGetSession } from '../controllers/authController.js';

const router = Router();

router.post('/session', createOrGetSession);

export default router;
