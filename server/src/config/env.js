import 'dotenv/config';

const origins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  clientOrigins: origins,
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqCommentaryModel: process.env.GROQ_COMMENTARY_MODEL || 'openai/gpt-oss-20b',
  groqAnswerModel: process.env.GROQ_ANSWER_MODEL || 'openai/gpt-oss-120b',
  groqModerationModel: process.env.GROQ_MODERATION_MODEL || 'openai/gpt-oss-safeguard-20b',
  groqModerationFallbackModel: process.env.GROQ_MODERATION_FALLBACK_MODEL || 'openai/gpt-oss-20b',
  aiCommentaryEnabled: process.env.AI_COMMENTARY_ENABLED !== 'false',
  aiCommentaryDailyCallCap: Number(process.env.AI_COMMENTARY_DAILY_CALL_CAP || 800),
  simulatorEnabled: process.env.SIMULATOR_ENABLED !== 'false',
  simIntervalMs: Number(process.env.SIM_INTERVAL_MS || 2500),
  matchOvers: Number(process.env.MATCH_OVERS || 5),
  ballRetentionDays: Number(process.env.BALL_RETENTION_DAYS || 10),
  redisUrl: process.env.REDIS_URL || '',
  instanceId: process.env.INSTANCE_ID || 'a'
};
