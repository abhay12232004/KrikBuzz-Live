import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import matchRoutes from './routes/matches.js';
import meRoutes from './routes/me.js';
import wsTicketRoutes from './routes/wsTicket.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin) return cb(null, true);
        if (env.clientOrigins.includes(origin)) return cb(null, true);
        if (!env.isProd && origin.startsWith('http://localhost:')) return cb(null, true);
        return cb(null, false);
      },
      credentials: false
    })
  );
  app.use(express.json({ limit: '10kb' }));

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/me', meRoutes);
  app.use('/api/ws-ticket', wsTicketRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Route not found', details: [] }
    });
  });

  app.use(errorHandler);
  return app;
}
