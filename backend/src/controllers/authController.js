import { User } from '../models/User.js';
import { TokenTransaction } from '../models/TokenTransaction.js';
import { TOKEN_COSTS } from '../config/constants.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logger } from '../utils/logger.js';

const serializeUser = (user) => ({
  id: user._id.toString(),
  email: user.email,
  name: user.name,
  photoURL: user.photoURL,
  tokens: user.tokens,
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/session
 * Upserts the verified Firebase user in MongoDB and grants 1000 tokens once on creation.
 */
export const createOrGetSession = asyncHandler(async (req, res) => {
  const { uid, email, name, photoURL } = req.firebaseUser;

  let user = await User.findOne({ firebaseUid: uid });
  let isNewUser = false;

  if (!user) {
    try {
      user = await User.create({
        firebaseUid: uid,
        email,
        name,
        photoURL,
        tokens: TOKEN_COSTS.SIGNUP_BONUS,
      });
      isNewUser = true;

      await TokenTransaction.create({
        userId: user._id,
        type: 'signup_bonus',
        amount: TOKEN_COSTS.SIGNUP_BONUS,
        balanceAfter: user.tokens,
        note: 'Welcome signup bonus',
      });

      logger.info('user_created', { userId: user._id.toString(), bonus: TOKEN_COSTS.SIGNUP_BONUS });
    } catch (err) {
      // Handle race condition if two concurrent requests hit /auth/session on first login
      if (err.code === 11000) {
        user = await User.findOne({ firebaseUid: uid });
      } else {
        throw err;
      }
    }
  } else {
    let changed = false;
    if (name && user.name !== name) {
      user.name = name;
      changed = true;
    }
    if (photoURL && user.photoURL !== photoURL) {
      user.photoURL = photoURL;
      changed = true;
    }
    if (changed) await user.save();
  }

  res.status(isNewUser ? 201 : 200).json({
    success: true,
    data: {
      user: serializeUser(user),
      isNewUser,
    },
  });
});
