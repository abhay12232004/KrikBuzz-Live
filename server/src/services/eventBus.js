import { EventEmitter } from 'node:events';
import Redis from 'ioredis';
import { env } from '../config/env.js';
import { logInfo, logWarn, logError } from '../utils/logger.js';

const localEmitter = new EventEmitter();
localEmitter.setMaxListeners(50);

let pubClient = null;
let subClient = null;
let redisActive = false;
const handlers = new Set();

function dispatch(payload) {
  for (const fn of handlers) {
    try {
      fn(payload);
    } catch (err) {
      logError('eventBus handler error', { message: err.message });
    }
  }
}

export async function initEventBus({ onReconnect } = {}) {
  if (!env.redisUrl) {
    logInfo('EventBus running in local mode (no REDIS_URL)');
    localEmitter.on('event', dispatch);
    return { mode: 'local' };
  }

  try {
    pubClient = new Redis(env.redisUrl, { maxRetriesPerRequest: 2 });
    subClient = new Redis(env.redisUrl, { maxRetriesPerRequest: 2 });

    pubClient.on('error', (err) => logWarn('Redis pub error', { message: err.message }));
    subClient.on('error', (err) => logWarn('Redis sub error', { message: err.message }));

    subClient.on('pmessage', (_pattern, _channel, message) => {
      try {
        const parsed = JSON.parse(message);
        dispatch(parsed);
      } catch (err) {
        logWarn('Redis message parse failed', { message: err.message });
      }
    });

    subClient.on('ready', () => {
      if (redisActive && onReconnect) {
        logInfo('Redis reconnected; triggering room catchUp');
        onReconnect();
      }
      redisActive = true;
    });

    await subClient.psubscribe('kb:match:*');
    logInfo('EventBus running in Redis Pub/Sub mode');
    return { mode: 'redis' };
  } catch (err) {
    logWarn('Redis init failed, falling back to local mode', { message: err.message });
    redisActive = false;
    localEmitter.on('event', dispatch);
    return { mode: 'local' };
  }
}

export function isRedisEnabled() {
  return redisActive;
}

export function subscribe(handler) {
  handlers.add(handler);
  return () => handlers.delete(handler);
}

export async function publish(matchId, event, options = {}) {
  const payload = {
    matchId,
    event,
    userId: options.userId ? String(options.userId) : null
  };

  if (redisActive && pubClient) {
    try {
      await pubClient.publish(`kb:match:${matchId}`, JSON.stringify(payload));
      return;
    } catch (err) {
      logWarn('Redis publish failed, delivering locally', { message: err.message });
    }
  }
  localEmitter.emit('event', payload);
}

export async function closeEventBus() {
  try {
    if (subClient) await subClient.quit();
    if (pubClient) await pubClient.quit();
  } catch (err) {
    logWarn('Redis quit error', { message: err.message });
  }
  pubClient = null;
  subClient = null;
  redisActive = false;
  localEmitter.removeAllListeners('event');
}
