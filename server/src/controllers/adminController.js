import { performAdminAction } from '../simulator/engine.js';
import { getSocketCount } from '../websocket/hub.js';
import { getCommentaryQueueLength } from '../jobs/commentaryWorker.js';
import { getAiCallsToday } from '../services/ai/budget.js';
import { isRedisEnabled } from '../services/eventBus.js';
import { buildScoreAfter } from '../services/scoring.js';

export async function simulateMatch(req, res) {
  const action = req.validatedBody?.action || 'start';
  const result = await performAdminAction(req.match._id, action);
  return res.status(200).json(result);
}

export async function getAdminStatus(req, res) {
  const m = req.match;
  const scoreboard = buildScoreAfter(m.innings, m.cycle, m.oversPerInnings);
  const aiCallsToday = await getAiCallsToday();

  return res.status(200).json({
    status: m.simulator?.status || 'stopped',
    cycle: m.cycle,
    innings: scoreboard.innings,
    score: `${scoreboard.runs}/${scoreboard.wickets}`,
    overs: scoreboard.overs,
    lastSeq: m.lastSeq || 0,
    sockets: getSocketCount(m._id),
    queueLength: getCommentaryQueueLength(),
    aiCallsToday,
    redis: isRedisEnabled() ? 'on' : 'off'
  });
}
