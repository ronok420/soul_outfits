import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../core/utils/logger.js';

export async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, maxPoolSize: process.env.VERCEL ? 3 : 10 });
  logger.info({ db: mongoose.connection.name }, 'mongo connected');
}
