import { verifyIdToken as defaultVerifyIdToken } from '../config/firebase.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

let tokenVerifier = defaultVerifyIdToken;

/**
 * Allows tests to swap in a mock verifier without touching production code.
 */
export const setTokenVerifier = (fn) => {
  tokenVerifier = fn || defaultVerifyIdToken;
};

/**
 * Verifies the Firebase ID token in `Authorization: Bearer <token>`.
 * Attaches `req.firebaseUser` and `req.user` (if the user already exists in MongoDB).
 */
export const verifyFirebaseToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required'));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return next(new ApiError(401, 'Authentication required'));
    }

    const decoded = await tokenVerifier(token);
    if (!decoded || !decoded.uid) {
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    req.firebaseUser = {
      uid: decoded.uid,
      email: decoded.email || '',
      name: decoded.name || decoded.email?.split('@')[0] || 'Candidate',
      photoURL: decoded.picture || '',
    };

    const userDoc = await User.findOne({ firebaseUid: decoded.uid }).lean();
    req.user = userDoc ? { ...userDoc, id: userDoc._id.toString() } : null;

    return next();
  } catch {
    return next(new ApiError(401, 'Invalid or expired authentication token'));
  }
};

/**
 * Ensures the authenticated Firebase user has an initialized Mongo User record.
 */
export const requireDbUser = (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'User session not initialized. Please sign in again.'));
  }
  return next();
};
