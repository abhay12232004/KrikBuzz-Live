import mongoose from 'mongoose';
import { env } from './env.js';
import { logInfo, logError } from '../utils/logger.js';

export async function connectDb() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is empty. Please set it in server/.env.');
  }
  await mongoose.connect(env.mongodbUri, {
    autoIndex: true
  });
  logInfo('MongoDB connected');
}

export async function disconnectDb() {
  try {
    await mongoose.disconnect();
    logInfo('MongoDB disconnected');
  } catch (err) {
    logError('MongoDB disconnect error', { message: err.message });
  }
}
