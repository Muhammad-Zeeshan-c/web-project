import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { TOKEN_COSTS, INTERVIEW_LIMITS } from './config/constants.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { verifyFirebaseToken, requireDbUser } from './middleware/verifyFirebaseToken.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import analyzeRoutes from './routes/analyzeRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import mockInterviewRoutes from './routes/mockInterviewRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import jobRoutes from './routes/jobRoutes.js';

export const createApp = () => {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(mongoSanitize());

  if (env.nodeEnv !== 'test') {
    app.use(morgan('tiny'));
  }

  app.use(generalLimiter);

  // Public health check
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', service: 'ace-it-api' } });
  });

  // Public token cost config so frontend UI stays in sync
  app.get('/api/config/costs', (_req, res) => {
    res.json({
      success: true,
      data: {
        costs: TOKEN_COSTS,
        limits: INTERVIEW_LIMITS,
      },
    });
  });

  // Router-level authentication guard: every route below requires a valid Firebase ID token
  const protectedRouter = express.Router();
  protectedRouter.use(verifyFirebaseToken);

  protectedRouter.use('/auth', authRoutes);
  protectedRouter.use('/user', requireDbUser, userRoutes);
  protectedRouter.use('/analyze', requireDbUser, analyzeRoutes);
  protectedRouter.use('/interview', requireDbUser, interviewRoutes);
  protectedRouter.use('/mock-interview', requireDbUser, mockInterviewRoutes);
  protectedRouter.use('/history', requireDbUser, historyRoutes);
  protectedRouter.use('/jobs', requireDbUser, jobRoutes);

  app.use('/api', protectedRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
