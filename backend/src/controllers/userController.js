import { User } from '../models/User.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { UserMemory } from '../models/UserMemory.js';
import { TokenTransaction } from '../models/TokenTransaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logger } from '../utils/logger.js';

/**
 * GET /api/user/me
 */
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  res.json({
    success: true,
    data: {
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        photoURL: user.photoURL,
        tokens: user.tokens,
        createdAt: user.createdAt,
      },
    },
  });
});

/**
 * DELETE /api/user/me/data
 * Privacy feature: deletes the authenticated user's analyses, interview sessions, and AI memory.
 * Token ledger and user record remain so signup bonus cannot be farmed by re-deleting.
 */
export const deleteMyData = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const [analysesRes, sessionsRes, memoryRes] = await Promise.all([
    ResumeAnalysis.deleteMany({ userId }),
    InterviewSession.deleteMany({ userId }),
    UserMemory.deleteMany({ userId }),
  ]);

  logger.info('user_data_deleted', {
    userId,
    analysesDeleted: analysesRes.deletedCount,
    sessionsDeleted: sessionsRes.deletedCount,
    memoryDeleted: memoryRes.deletedCount,
  });

  res.json({
    success: true,
    data: {
      deleted: {
        analyses: analysesRes.deletedCount,
        interviews: sessionsRes.deletedCount,
        memory: memoryRes.deletedCount,
      },
    },
  });
});

/**
 * GET /api/user/transactions
 */
export const getMyTransactions = asyncHandler(async (req, res) => {
  const transactions = await TokenTransaction.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({
    success: true,
    data: { transactions },
  });
});
