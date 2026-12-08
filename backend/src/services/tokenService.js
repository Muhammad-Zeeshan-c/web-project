import { User } from '../models/User.js';
import { TokenTransaction } from '../models/TokenTransaction.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

/**
 * Atomically check and deduct tokens from a user's balance.
 * Prevents race conditions / double-spend via a single conditional findOneAndUpdate.
 */
export const deductTokens = async ({ userId, amount, type, refId = null, note = '' }) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new ApiError(400, 'Invalid token deduction amount');
  }

  const updatedUser = await User.findOneAndUpdate(
    { _id: userId, tokens: { $gte: amount } },
    { $inc: { tokens: -amount } },
    { new: true }
  );

  if (!updatedUser) {
    const existing = await User.findById(userId).select('tokens').lean();
    const available = existing ? existing.tokens : 0;
    throw new ApiError(402, `Insufficient tokens. Required ${amount}, available ${available}.`, {
      required: amount,
      available,
    });
  }

  await TokenTransaction.create({
    userId,
    type,
    amount: -amount,
    balanceAfter: updatedUser.tokens,
    refId,
    note,
  });

  logger.info('tokens_deducted', {
    userId: userId.toString(),
    type,
    amount,
    balanceAfter: updatedUser.tokens,
  });

  return updatedUser.tokens;
};

/**
 * Refund tokens to a user's balance (e.g., if AI call or DB write fails after charging).
 */
export const refundTokens = async ({ userId, amount, refId = null, note = 'Automatic refund on failure' }) => {
  if (!Number.isInteger(amount) || amount <= 0) {
    return null;
  }

  const updatedUser = await User.findOneAndUpdate(
    { _id: userId },
    { $inc: { tokens: amount } },
    { new: true }
  );

  if (!updatedUser) {
    logger.error('token_refund_user_missing', { userId: userId.toString(), amount });
    return null;
  }

  await TokenTransaction.create({
    userId,
    type: 'refund',
    amount,
    balanceAfter: updatedUser.tokens,
    refId,
    note,
  });

  logger.info('tokens_refunded', {
    userId: userId.toString(),
    amount,
    balanceAfter: updatedUser.tokens,
  });

  return updatedUser.tokens;
};
