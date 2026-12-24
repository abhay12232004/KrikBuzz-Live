import { Ball } from '../models/Ball.js';
import { COMMENTARY_BATCH, COMMENTARY_FLUSH_MS, COMMENTARY_DEADLINE_MS } from '../config/constants.js';
import { generateCommentaryBatch } from '../services/ai/commentary.js';
import { buildTemplateCommentary } from '../services/ai/templates.js';
import { publish } from '../services/eventBus.js';
import { logWarn } from '../utils/logger.js';

const queue = [];
const queuedSeqs = new Set();
let flushTimer = null;
let flushing = false;
let leaderCheck = () => true;
let roomCheck = () => true;

export function configureCommentaryWorker({ isLeader, hasListeners }) {
  if (isLeader) leaderCheck = isLeader;
  if (hasListeners) roomCheck = hasListeners;
}

export function getCommentaryQueueLength() {
  return queue.length;
}

export function enqueueCommentary(ballDoc) {
  if (!ballDoc) return;
  const key = `${ballDoc.matchId}:${ballDoc.seq}`;
  if (queuedSeqs.has(key)) return;
  queuedSeqs.add(key);
  queue.push({
    _id: ballDoc._id,
    matchId: ballDoc.matchId,
    seq: ballDoc.seq,
    strikerName: ballDoc.strikerName,
    bowlerName: ballDoc.bowlerName,
    runs: ballDoc.runs,
    extraType: ballDoc.extraType,
    wicket: ballDoc.wicket,
    isFreeHit: ballDoc.isFreeHit,
    createdAt: ballDoc.createdAt ? new Date(ballDoc.createdAt).getTime() : Date.now()
  });

  if (queue.length >= COMMENTARY_BATCH) {
    flushNow();
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushNow, COMMENTARY_FLUSH_MS);
  }
}

async function flushNow() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (flushing || queue.length === 0) return;
  if (!leaderCheck()) return;

  flushing = true;
  const batch = queue.splice(0, COMMENTARY_BATCH);
  for (const item of batch) {
    queuedSeqs.delete(`${item.matchId}:${item.seq}`);
  }

  try {
    const byMatch = new Map();
    for (const item of batch) {
      const list = byMatch.get(item.matchId) || [];
      list.push(item);
      byMatch.set(item.matchId, list);
    }

    for (const [matchId, items] of byMatch.entries()) {
      const results = await generateCommentaryBatch(items, {
        roomHasListeners: roomCheck(matchId)
      });
      for (const item of items) {
        const res = results.get(item.seq) || {
          text: buildTemplateCommentary(item),
          source: 'template'
        };
        const upd = await Ball.updateOne(
          { _id: item._id, 'commentary.status': 'pending' },
          {
            $set: {
              'commentary.status': 'ready',
              'commentary.text': res.text,
              'commentary.source': res.source
            },
            $inc: { 'commentary.attempts': 1 }
          }
        );
        if (upd.modifiedCount > 0) {
          await publish(matchId, {
            type: 'commentary',
            seq: item.seq,
            text: res.text,
            source: res.source
          });
        }
      }
    }
  } catch (err) {
    logWarn('Commentary flush failed', { message: err.message });
  } finally {
    flushing = false;
    if (queue.length >= COMMENTARY_BATCH) {
      flushNow();
    } else if (queue.length > 0 && !flushTimer) {
      flushTimer = setTimeout(flushNow, COMMENTARY_FLUSH_MS);
    }
  }
}

export async function sweepPendingCommentary() {
  if (!leaderCheck()) return;
  try {
    const pending = await Ball.find({ 'commentary.status': 'pending' })
      .sort({ createdAt: 1 })
      .limit(40)
      .lean();

    const now = Date.now();
    for (const b of pending) {
      const ageMs = now - new Date(b.createdAt).getTime();
      if (ageMs >= COMMENTARY_DEADLINE_MS) {
        const text = buildTemplateCommentary(b);
        const upd = await Ball.updateOne(
          { _id: b._id, 'commentary.status': 'pending' },
          {
            $set: {
              'commentary.status': 'ready',
              'commentary.text': text,
              'commentary.source': 'template'
            },
            $inc: { 'commentary.attempts': 1 }
          }
        );
        if (upd.modifiedCount > 0) {
          await publish(b.matchId, {
            type: 'commentary',
            seq: b.seq,
            text,
            source: 'template'
          });
        }
      } else {
        enqueueCommentary(b);
      }
    }
  } catch (err) {
    logWarn('sweepPendingCommentary failed', { message: err.message });
  }
}
