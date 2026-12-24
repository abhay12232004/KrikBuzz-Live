import { Match } from '../models/Match.js';
import { PredictionWindow } from '../models/PredictionWindow.js';
import { env } from '../config/env.js';
import { DEMO_MATCH_ID } from '../config/constants.js';
import { commitBall } from '../services/ballService.js';
import { createInningsState } from '../services/scoring.js';
import { voidOpenWindowsAndPredictions } from '../services/predictionService.js';
import { publish } from '../services/eventBus.js';
import { tryAcquireOrRenewLease, releaseLease } from './lease.js';
import { logInfo, logWarn } from '../utils/logger.js';

let stopped = true;
let timer = null;

async function scheduleNext(delayMs) {
  if (stopped) return;
  timer = setTimeout(tick, Math.max(0, delayMs));
}

async function tick() {
  if (stopped) return;
  const start = Date.now();
  try {
    const isLeader = await tryAcquireOrRenewLease();
    if (!isLeader) {
      scheduleNext(env.simIntervalMs);
      return;
    }

    const match = await Match.findById(DEMO_MATCH_ID).select('simulator lastSeq').lean();
    if (!match || match.simulator?.status !== 'running') {
      scheduleNext(env.simIntervalMs);
      return;
    }

    await commitBall(DEMO_MATCH_ID);
  } catch (err) {
    logWarn('Simulator tick failed', { message: err.message });
  }
  const elapsed = Date.now() - start;
  scheduleNext(Math.max(0, env.simIntervalMs - elapsed));
}

export async function startSimulator() {
  if (!env.simulatorEnabled) {
    logInfo('Simulator disabled via SIMULATOR_ENABLED=false');
    return;
  }
  stopped = false;
  // Wait 10 s after seeding when lastSeq is 0 so fans can predict over 1
  const match = await Match.findById(DEMO_MATCH_ID).select('lastSeq').lean().catch(() => null);
  const initialDelay = match && match.lastSeq === 0 ? 10_000 : 1000;
  logInfo('Simulator engine started', { intervalMs: env.simIntervalMs, initialDelay });
  scheduleNext(initialDelay);
}

export async function stopSimulator() {
  stopped = true;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  await releaseLease();
}

export async function performAdminAction(matchId, action) {
  const match = await Match.findById(matchId);
  if (!match) return null;

  if (action === 'start') {
    match.simulator.status = 'running';
    await match.save();
    return { status: 'running', cycle: match.cycle, lastSeq: match.lastSeq };
  }

  if (action === 'stop') {
    match.simulator.status = 'stopped';
    await match.save();
    return { status: 'stopped', cycle: match.cycle, lastSeq: match.lastSeq };
  }

  if (action === 'ball') {
    const ball = await commitBall(matchId);
    const updated = await Match.findById(matchId).select('simulator cycle lastSeq').lean();
    return {
      status: updated.simulator?.status || 'stopped',
      cycle: updated.cycle,
      lastSeq: ball.seq
    };
  }

  if (action === 'reset') {
    const oldCycle = match.cycle;
    await voidOpenWindowsAndPredictions(matchId, oldCycle, null);

    match.cycle += 1;
    match.firstInningsRuns = null;
    match.innings = createInningsState({
      number: 1,
      battingTeam: match.teams[0].code,
      bowlingTeam: match.teams[1].code,
      target: null
    });
    match.markModified('innings');
    await match.save();

    await PredictionWindow.updateOne(
      { matchId, cycle: match.cycle, innings: 1, over: 1 },
      { $setOnInsert: { status: 'open', entries: 0 } },
      { upsert: true }
    );
    await publish(matchId, {
      type: 'window',
      cycle: match.cycle,
      innings: 1,
      over: 1,
      status: 'open'
    });
    return { status: match.simulator?.status || 'stopped', cycle: match.cycle, lastSeq: match.lastSeq };
  }

  return null;
}
