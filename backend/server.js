import { validateEnv, env } from './src/config/env.js';
import { connectDB } from './src/config/db.js';
import { getFirebaseAdmin } from './src/config/firebase.js';
import { createApp } from './src/app.js';
import { logger } from './src/utils/logger.js';

const startServer = async () => {
  try {
    validateEnv();
    getFirebaseAdmin();
    await connectDB(env.mongodbUri);

    const app = createApp();
    app.listen(env.port, () => {
      logger.info('server_started', { port: env.port, env: env.nodeEnv });
    });
  } catch (err) {
    logger.error('server_boot_failed', { message: err.message });
    process.exit(1);
  }
};

startServer();
