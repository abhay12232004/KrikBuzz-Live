import { Ball } from '../models/Ball.js';
import { REPLAY_PAGE } from '../config/constants.js';
import { serializeBall } from '../utils/serialize.js';

const MAX_BUFFER = 2000;
const MAX_BUFFERED_AMOUNT = 1024 * 1024; // 1 MB

export function sendJson(ws, obj) {
  if (ws.readyState !== 1) return false;
  if (ws.bufferedAmount > MAX_BUFFERED_AMOUNT) {
    ws.close(1013, 'Slow consumer');
    return false;
  }
  ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj));
  return true;
}

async function waitForDrain(ws) {
  if (ws.readyState !== 1) return;
  if (ws.bufferedAmount <= MAX_BUFFERED_AMOUNT) return;
  await new Promise((resolve) => {
    const t = setTimeout(resolve, 100);
    const check = () => {
      clearTimeout(t);
      resolve();
    };
    ws.once('close', check);
    ws.once('error', check);
  });
}

export async function catchUp(client) {
  if (client.catchingUp) {
    client.needsRecatch = true;
    return;
  }
  client.catchingUp = true;
  client.mode = 'replaying';
  let replayedCount = 0;

  try {
    let page;
    do {
      if (client.ws.readyState !== 1) return;
      page = await Ball.find({
        matchId: client.matchId,
        seq: { $gt: client.lastSent }
      })
        .sort({ seq: 1 })
        .limit(REPLAY_PAGE)
        .lean();

      for (const b of page) {
        const serialized = serializeBall(b);
        if (sendJson(client.ws, { type: 'ball', seq: serialized.seq, ball: serialized })) {
          client.lastSent = serialized.seq;
          replayedCount += 1;
        } else {
          return;
        }
      }
      await waitForDrain(client.ws);
    } while (page.length === REPLAY_PAGE);

    // No await from here to the end of flush
    const queued = client.buffer
      .splice(0)
      .sort((a, b) => (a.seq ?? Infinity) - (b.seq ?? Infinity));
    client.mode = 'live';
    for (const e of queued) {
      deliverEvent(client, e);
    }
    sendJson(client.ws, {
      type: 'replay_end',
      lastSeq: client.lastSent,
      count: replayedCount
    });
  } catch {
    try {
      client.ws.close(1011, 'Replay failed');
    } catch {
      // ignore
    }
  } finally {
    client.catchingUp = false;
    if (client.needsRecatch && client.ws.readyState === 1) {
      client.needsRecatch = false;
      catchUp(client);
    }
  }
}

export function deliverEvent(client, event, rawString = null) {
  if (client.mode === 'replaying') {
    client.buffer.push(event);
    if (client.buffer.length > MAX_BUFFER) {
      client.ws.close(1013, 'Replay buffer overflow');
    }
    return;
  }

  if (event.type !== 'ball') {
    sendJson(client.ws, rawString || event);
    return;
  }

  if (event.seq <= client.lastSent) {
    return; // duplicate
  }

  if (event.seq > client.lastSent + 1) {
    client.buffer.push(event);
    catchUp(client);
    return;
  }

  if (sendJson(client.ws, rawString || event)) {
    client.lastSent = event.seq;
  }
}
