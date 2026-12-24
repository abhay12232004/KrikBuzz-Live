import { WebSocketServer } from 'ws';
import { Match } from '../models/Match.js';
import { env } from '../config/env.js';
import { WS_HEARTBEAT_MS, WS_PING_MS } from '../config/constants.js';
import { subscribe } from '../services/eventBus.js';
import { catchUp, deliverEvent, sendJson } from './replay.js';
import { attachConnectionHandlers } from './connection.js';
import { logWarn } from '../utils/logger.js';

const rooms = new Map(); // matchId -> Set<client>
let wss = null;
let heartbeatTimer = null;
let pingTimer = null;
let unsubBus = null;

function getRoom(matchId) {
  let room = rooms.get(matchId);
  if (!room) {
    room = new Set();
    rooms.set(matchId, room);
  }
  return room;
}

export function getSocketCount(matchId = null) {
  if (matchId) return rooms.get(matchId)?.size || 0;
  let total = 0;
  for (const r of rooms.values()) total += r.size;
  return total;
}

export function roomHasListeners(matchId) {
  return (rooms.get(matchId)?.size || 0) > 0;
}

export function triggerAllCatchUp() {
  for (const room of rooms.values()) {
    for (const client of room) {
      if (client.ws.readyState === 1) {
        catchUp(client);
      }
    }
  }
}

function handleBusPayload({ matchId, event, userId }) {
  const room = rooms.get(matchId);
  if (!room || room.size === 0) return;

  const raw = JSON.stringify(event);
  for (const client of room) {
    if (userId && client.userId !== userId) continue;
    deliverEvent(client, event, raw);
  }
}

function isOriginAllowed(origin) {
  if (!origin) return true; // Test tools / CLI clients without Origin
  if (env.clientOrigins.includes(origin)) return true;
  if (!env.isProd && origin.startsWith('http://localhost:')) return true;
  return false;
}

export function initWebSocketHub(httpServer) {
  wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  unsubBus = subscribe(handleBusPayload);

  httpServer.on('upgrade', async (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }

    const origin = req.headers.origin;
    if (!isOriginAllowed(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    const matchId = url.searchParams.get('matchId') || '';
    const sinceRaw = url.searchParams.get('since');

    wss.handleUpgrade(req, socket, head, async (ws) => {
      try {
        if (!matchId) {
          ws.close(4004, 'Match not found');
          return;
        }
        const match = await Match.findById(matchId).select('_id lastSeq').lean();
        if (!match) {
          ws.close(4004, 'Match not found');
          return;
        }

        let since = null;
        if (sinceRaw !== null && sinceRaw !== '') {
          const parsed = Number(sinceRaw);
          if (!Number.isInteger(parsed) || parsed < 0) {
            ws.close(4000, 'Invalid since');
            return;
          }
          since = parsed;
        }

        const room = getRoom(matchId);
        const client = {
          ws,
          matchId,
          userId: null,
          lastSent: since !== null ? since : match.lastSeq,
          mode: since !== null ? 'replaying' : 'live',
          buffer: [],
          catchingUp: false,
          needsRecatch: false
        };

        // Join room SYNCHRONOUSLY before any async replay query
        room.add(client);

        attachConnectionHandlers(client, (c) => {
          room.delete(c);
          if (room.size === 0) rooms.delete(matchId);
        });

        sendJson(ws, { type: 'hello', matchId, lastSeq: match.lastSeq });

        if (since !== null) {
          catchUp(client);
        }
      } catch (err) {
        logWarn('WS upgrade handler error', { message: err.message });
        try {
          ws.close(1011, 'Server error');
        } catch {
          // ignore
        }
      }
    });
  });

  // Heartbeat every 10s: broadcast heartbeat + repair any socket behind Match.lastSeq
  heartbeatTimer = setInterval(async () => {
    for (const [matchId, room] of rooms.entries()) {
      if (room.size === 0) continue;
      try {
        const match = await Match.findById(matchId).select('lastSeq').lean();
        if (!match) continue;
        const raw = JSON.stringify({ type: 'heartbeat', lastSeq: match.lastSeq });
        for (const client of room) {
          if (client.ws.readyState !== 1) continue;
          sendJson(client.ws, raw);
          if (client.mode === 'live' && client.lastSent < match.lastSeq) {
            catchUp(client);
          }
        }
      } catch {
        // ignore transient DB hiccup
      }
    }
  }, WS_HEARTBEAT_MS);

  // Protocol ping every 30s to terminate dead connections
  pingTimer = setInterval(() => {
    if (!wss) return;
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, WS_PING_MS);

  return wss;
}

export async function closeWebSocketHub() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
  if (unsubBus) {
    unsubBus();
    unsubBus = null;
  }
  if (wss) {
    for (const ws of wss.clients) {
      try {
        ws.close(1012, 'Server restarting');
      } catch {
        // ignore
      }
    }
    await new Promise((resolve) => wss.close(resolve));
    wss = null;
  }
  rooms.clear();
}
