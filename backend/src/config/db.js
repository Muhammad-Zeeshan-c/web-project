import dns from 'node:dns';
import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

// Ensure SRV lookups for MongoDB Atlas work reliably on Windows networks
dns.setServers(['8.8.8.8', '1.1.1.1']);

export const connectDB = async (uri) => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: true,
  });
  logger.info('db_connected', { host: mongoose.connection.host, name: mongoose.connection.name });
};
