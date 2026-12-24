import mongoose from 'mongoose';
import { Match } from '../models/Match.js';
import { Prediction } from '../models/Prediction.js';
import { PredictionWindow } from '../models/PredictionWindow.js';
import { LeaderboardEntry } from '../models/LeaderboardEntry.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { scorePrediction } from './scoring.js';
import { checkAndUnlockAchievements } from './achievementService.js';
import { getTopTen } from './leaderboardService.js';
import { publish } from './eventBus.js';
import { logInfo, logError } from '../utils/logger.js';

export async function submitPrediction({ userId, matchId, innings, over, bucket }) {
  const session = await mongoose.startSession();
  try {
    let created = null;
    await session.withTransaction(async () => {
      const match = await Match.findById(matchId).session(session);
      if (!match) {
        throw new AppError(404, 'NOT_FOUND', 'Match not found');
      }
      if (over < 1 || over > match.oversPerInnings) {
        throw new AppError(400, 'VALIDATION_ERROR', `Over must be between 1 and ${match.oversPerInnings}`);
      }
      const cycle = match.cycle;

      const win = await PredictionWindow.findOneAndUpdate(
        { matchId, cycle, innings, over, status: 'open' },
        { $inc: { entries: 1 } },
        { new: true, session }
      );
      if (!win) {
        throw new AppError(
          409,
          'PREDICTION_LOCKED',
          `Over ${over} has started or is not open for predictions.`
        );
      }

      try {
        const docs = await Prediction.create(
          [{ userId, matchId, cycle, innings, over, bucket, status: 'pending' }],
          { session }
        );
        created = docs[0];
      } catch (err) {
        if (err && err.code === 11000) {
          throw new AppError(409, 'ALREADY_PREDICTED', 'You already predicted this over.');
        }
        throw err;
      }
    });

    return {
      id: String(created._id),
      cycle: created.cycle,
      innings: created.innings,
      over: created.over,
      bucket: created.bucket,
      status: created.status
    };
  } finally {
    await session.endSession();
  }
}

export async function evaluateWindow(windowDoc) {
  if (!windowDoc) return;
  const { matchId, cycle, innings, over, bucket: actualBucket, runs: actualRuns } = windowDoc;

  if (windowDoc.status === 'void') {
    await Prediction.updateMany(
      { matchId, cycle, innings, over, status: 'pending' },
      { $set: { status: 'void', points: 0, exact: false } }
    );
    return;
  }

  const pending = await Prediction.find({ matchId, cycle, innings, over, status: 'pending' }).lean();
  let scoredCount = 0;

  for (const pred of pending) {
    const { points, exact } = scorePrediction(pred.bucket, actualBucket);
    const now = new Date();
    const session = await mongoose.startSession();
    let unlocked = [];
    let updated = false;

    try {
      await session.withTransaction(async () => {
        const res = await Prediction.updateOne(
          { _id: pred._id, status: 'pending' },
          { $set: { status: 'scored', points, exact, scoredAt: now } },
          { session }
        );
        if (res.modifiedCount === 0) return;
        updated = true;

        const user = await User.findByIdAndUpdate(
          pred.userId,
          {
            $inc: {
              'stats.totalPredictions': 1,
              'stats.exactCorrect': exact ? 1 : 0,
              'stats.totalPoints': points
            }
          },
          { new: true, session }
        );

        await LeaderboardEntry.findOneAndUpdate(
          { matchId, userId: pred.userId },
          {
            $set: { name: user?.name || 'Fan', lastPointsAt: now },
            $inc: { points, exactCorrect: exact ? 1 : 0 }
          },
          { upsert: true, new: true, session }
        );

        unlocked = await checkAndUnlockAchievements(pred.userId, session);
      });

      if (updated) {
        scoredCount += 1;
        await publish(
          matchId,
          {
            type: 'prediction_result',
            cycle,
            innings,
            over,
            runs: actualRuns,
            bucket: actualBucket,
            points,
            exact,
            void: false
          },
          { userId: pred.userId }
        );
        for (const badge of unlocked) {
          await publish(
            matchId,
            {
              type: 'achievement_unlocked',
              code: badge.code,
              title: badge.title,
              unlockedAt: badge.unlockedAt
            },
            { userId: pred.userId }
          );
        }
      }
    } catch (err) {
      logError('evaluateWindow fan tx failed', { predId: String(pred._id), message: err.message });
    } finally {
      await session.endSession();
    }
  }

  await PredictionWindow.updateOne(
    { _id: windowDoc._id, status: 'complete' },
    { $set: { status: 'evaluated' } }
  );

  if (scoredCount > 0) {
    const top = await getTopTen(matchId);
    await publish(matchId, { type: 'leaderboard', top });
    logInfo('Evaluated prediction window', { matchId, cycle, innings, over, scoredCount });
  }
}

export async function voidOpenWindowsAndPredictions(matchId, cycle, innings) {
  const openOrLocked = await PredictionWindow.find({
    matchId,
    cycle,
    ...(innings ? { innings } : {}),
    status: { $in: ['open', 'locked'] }
  }).lean();

  for (const w of openOrLocked) {
    await PredictionWindow.updateOne({ _id: w._id }, { $set: { status: 'void' } });
    const pending = await Prediction.find({
      matchId,
      cycle: w.cycle,
      innings: w.innings,
      over: w.over,
      status: 'pending'
    }).lean();

    if (pending.length > 0) {
      await Prediction.updateMany(
        { matchId, cycle: w.cycle, innings: w.innings, over: w.over, status: 'pending' },
        { $set: { status: 'void', points: 0, exact: false } }
      );
      for (const p of pending) {
        await publish(
          matchId,
          {
            type: 'prediction_result',
            cycle: w.cycle,
            innings: w.innings,
            over: w.over,
            runs: null,
            bucket: null,
            points: 0,
            exact: false,
            void: true
          },
          { userId: p.userId }
        );
      }
    }
  }
}
