import http from 'node:http';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { createApp } from './app.js';
import { initEventBus, closeEventBus } from './services/eventBus.js';
import {
  initWebSocketHub,
  closeWebSocketHub,
  roomHasListeners,
  triggerAllCatchUp
} from './websocket/hub.js';
import { configureCommentaryWorker } from './jobs/commentaryWorker.js';
import { startRecoveryJob, stopRecoveryJob } from './jobs/recovery.js';
import { startSimulator, stopSimulator } from './simulator/engine.js';
import { isLeaseHolder } from './simulator/lease.js';
import { logInfo, logError } from './utils/logger.js';

async function main() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is empty. Please set it in server/.env.');
  }

  await connectDb();
  await initEventBus({ onReconnect: triggerAllCatchUp });

  configureCommentaryWorker({
    isLeader: isLeaseHolder,
    hasListeners: roomHasListeners
  });

  const app = createApp();
  const server = http.createServer(app);
  initWebSocketHub(server);

  server.listen(env.port, () => {
    logInfo('Krikbuzz Live server listening', { port: env.port, instance: env.instanceId });
  });

  startRecoveryJob();
  await startSimulator();

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    logInfo('Shutting down gracefully', { signal });
    stopRecoveryJob();
    await stopSimulator();
    await closeWebSocketHub();
    await closeEventBus();
    await new Promise((resolve) => server.close(resolve));
    await disconnectDb();
    process.exit(0);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logError('Server failed to start', { message: err.message });
  process.exit(1);
});
