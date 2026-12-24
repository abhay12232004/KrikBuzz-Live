import mongoose from 'mongoose';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { PredictionWindow } from '../models/PredictionWindow.js';
import { applyDelivery, createInningsState, runsToBucket } from './scoring.js';
import { generateRandomDelivery } from '../simulator/outcome.js';
import { serializeBall } from '../utils/serialize.js';
import { publish } from './eventBus.js';
import { evaluateWindow, voidOpenWindowsAndPredictions } from './predictionService.js';
import { enqueueCommentary } from '../jobs/commentaryWorker.js';
import { generateInningsSummary } from './ai/summary.js';
import { logInfo, logError } from '../utils/logger.js';

// Per-match mutex so commits and publishes stay strictly in seq order within a process
const mutexMap = new Map();

function withMatchLock(matchId, fn) {
  const prev = mutexMap.get(matchId) || Promise.resolve();
  const next = prev.then(fn, fn);
  mutexMap.set(
    matchId,
    next.finally(() => {
      if (mutexMap.get(matchId) === next) mutexMap.delete(matchId);
    })
  );
  return next;
}

async function upsertWindow(filter, setOnInsertStatus, session) {
  await PredictionWindow.updateOne(
    filter,
    { $setOnInsert: { status: setOnInsertStatus, entries: 0 } },
    { upsert: true, session }
  );
}

export async function commitBall(matchId, deliveryInput = null) {
  return withMatchLock(matchId, async () => {
    const startMs = Date.now();
    // Generate random outcome BEFORE the transaction so retries have no side effects
    const currentPeek = await Match.findById(matchId).lean();
    if (!currentPeek) {
      throw new Error(`Match ${matchId} not found`);
    }
    const delivery = deliveryInput || generateRandomDelivery(Boolean(currentPeek.innings?.freeHit));

    const session = await mongoose.startSession();
    let committedBall = null;
    let windowEvents = [];
    let completedWindowToEval = null;
    let inningsEndedMeta = null;
    let shouldVoidInnings = null;

    try {
      await session.withTransaction(async () => {
        windowEvents = [];
        completedWindowToEval = null;
        inningsEndedMeta = null;
        shouldVoidInnings = null;

        const match = await Match.findById(matchId).session(session);
        if (!match) throw new Error(`Match ${matchId} not found`);

        // If current innings finished on a previous ball, roll into next innings or next cycle first
        if (match.innings.completed) {
          if (match.innings.number === 1) {
            const target = match.innings.runs + 1;
            match.firstInningsRuns = match.innings.runs;
            match.innings = createInningsState({
              number: 2,
              battingTeam: match.teams[1].code,
              bowlingTeam: match.teams[0].code,
              target
            });
          } else {
            match.cycle += 1;
            match.firstInningsRuns = null;
            match.innings = createInningsState({
              number: 1,
              battingTeam: match.teams[0].code,
              bowlingTeam: match.teams[1].code,
              target: null
            });
          }
          match.markModified('innings');
          // Ensure window 1 of the new innings exists and is open
          await upsertWindow(
            { matchId, cycle: match.cycle, innings: match.innings.number, over: 1 },
            'open',
            session
          );
        }

        const { state, ball, events } = applyDelivery(
          {
            cycle: match.cycle,
            oversPerInnings: match.oversPerInnings,
            innings: match.innings.toObject ? match.innings.toObject() : match.innings
          },
          delivery
        );

        const prevSeq = match.lastSeq;
        const seq = prevSeq + 1;

        const updatedMatch = await Match.findOneAndUpdate(
          { _id: matchId, lastSeq: prevSeq },
          {
            $set: {
              innings: state,
              cycle: match.cycle,
              firstInningsRuns: state.number === 1 ? state.runs : match.firstInningsRuns,
              lastSeq: seq
            }
          },
          { new: true, session }
        );
        if (!updatedMatch) {
          throw new Error('SEQUENCE_CONFLICT');
        }

        const ballDocs = await Ball.create(
          [
            {
              matchId,
              seq,
              ...ball,
              commentary: { status: 'pending', text: null, source: null, attempts: 0 }
            }
          ],
          { session }
        );
        committedBall = ballDocs[0];

        // Prediction window transitions inside the same transaction
        const curCycle = match.cycle;
        const curInnings = state.number;
        const curOver = events.overNumber;

        if (events.isFirstBallOfOver) {
          await PredictionWindow.updateOne(
            { matchId, cycle: curCycle, innings: curInnings, over: curOver },
            { $set: { status: 'locked' }, $setOnInsert: { entries: 0 } },
            { upsert: true, session }
          );
          windowEvents.push({ cycle: curCycle, innings: curInnings, over: curOver, status: 'locked' });

          // Open the next target over window
          if (curOver < match.oversPerInnings) {
            const nextOver = curOver + 1;
            await upsertWindow(
              { matchId, cycle: curCycle, innings: curInnings, over: nextOver },
              'open',
              session
            );
            windowEvents.push({ cycle: curCycle, innings: curInnings, over: nextOver, status: 'open' });
          } else if (curInnings === 1) {
            await upsertWindow(
              { matchId, cycle: curCycle, innings: 2, over: 1 },
              'open',
              session
            );
            windowEvents.push({ cycle: curCycle, innings: 2, over: 1, status: 'open' });
          } else {
            await upsertWindow(
              { matchId, cycle: curCycle + 1, innings: 1, over: 1 },
              'open',
              session
            );
            windowEvents.push({ cycle: curCycle + 1, innings: 1, over: 1, status: 'open' });
          }
        }

        if (events.overCompleted) {
          const overBalls = await Ball.find({
            matchId,
            cycle: curCycle,
            innings: curInnings,
            over: curOver
          })
            .session(session)
            .lean();
          const overRuns = overBalls.reduce((sum, b) => sum + (b.runs?.total || 0), 0);
          const actualBucket = runsToBucket(overRuns);

          const winDoc = await PredictionWindow.findOneAndUpdate(
            { matchId, cycle: curCycle, innings: curInnings, over: curOver },
            { $set: { status: 'complete', runs: overRuns, bucket: actualBucket } },
            { new: true, upsert: true, session }
          );
          completedWindowToEval = winDoc.toObject ? winDoc.toObject() : winDoc;
          windowEvents.push({
            cycle: curCycle,
            innings: curInnings,
            over: curOver,
            status: 'complete'
          });
        }

        if (events.inningsEnded) {
          inningsEndedMeta = { matchId, cycle: curCycle, innings: curInnings };
          if (!events.overCompleted) {
            shouldVoidInnings = { matchId, cycle: curCycle, innings: curInnings };
          }
          // Ensure next innings over 1 window exists and is open
          const nextCycle = curInnings === 2 ? curCycle + 1 : curCycle;
          const nextInnings = curInnings === 2 ? 1 : 2;
          await upsertWindow(
            { matchId, cycle: nextCycle, innings: nextInnings, over: 1 },
            'open',
            session
          );
          windowEvents.push({ cycle: nextCycle, innings: nextInnings, over: 1, status: 'open' });
        }
      });
    } finally {
      await session.endSession();
    }

    // ---- AFTER COMMIT ONLY (no AI inside transaction) ----
    const serialized = serializeBall(committedBall);
    await publish(matchId, { type: 'ball', seq: serialized.seq, ball: serialized });

    for (const we of windowEvents) {
      await publish(matchId, { type: 'window', ...we });
    }

    // Enqueue commentary asynchronously (never delays ball broadcast)
    enqueueCommentary(committedBall);

    const ms = Date.now() - startMs;
    logInfo('Ball committed', { matchId, seq: serialized.seq, label: serialized.label, ms });

    if (completedWindowToEval) {
      evaluateWindow(completedWindowToEval).catch((err) =>
        logError('Async evaluateWindow failed', { message: err.message })
      );
    }

    if (shouldVoidInnings) {
      voidOpenWindowsAndPredictions(
        shouldVoidInnings.matchId,
        shouldVoidInnings.cycle,
        shouldVoidInnings.innings
      ).catch((err) => logError('Async void innings windows failed', { message: err.message }));
    }

    if (inningsEndedMeta) {
      generateInningsSummary(inningsEndedMeta).catch((err) =>
        logError('Async innings summary failed', { message: err.message })
      );
    }

    return serialized;
  });
}
