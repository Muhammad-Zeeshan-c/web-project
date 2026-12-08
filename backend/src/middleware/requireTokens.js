import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Pre-flight token check middleware (non-atomic fast fail before heavier work).
 * Atomic deduction still happens in tokenService.deductTokens().
 * @param {number | ((req: import('express').Request) => number)} costOrResolver
 */
export const requireTokens = (costOrResolver) => async (req, _res, next) => {
  try {
    const required = typeof costOrResolver === 'function' ? costOrResolver(req) : costOrResolver;
    const user = await User.findById(req.user.id).select('tokens').lean();
    const available = user ? user.tokens : 0;

    if (available < required) {
      return next(
        new ApiError(402, `Insufficient tokens. Required ${required}, available ${available}.`, {
          required,
          available,
        })
      );
    }
    return next();
  } catch (err) {
    return next(err);
  }
};
