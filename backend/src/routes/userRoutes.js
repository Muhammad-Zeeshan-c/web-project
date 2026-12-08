import { Router } from 'express';
import { getMe, deleteMyData, getMyTransactions } from '../controllers/userController.js';

const router = Router();

router.get('/me', getMe);
router.get('/transactions', getMyTransactions);
router.delete('/me/data', deleteMyData);

export default router;
