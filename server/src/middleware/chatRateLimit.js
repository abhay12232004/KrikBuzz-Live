import { RateLimit } from '../models/RateLimit.js';
import { CHAT_LIMIT } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

async function checkOnce(userId) {
  const now = new Date();
  const from = new Date(now.getTime() - CHAT_LIMIT.windowMs);
  return RateLimit.findOneAndUpdate(
    { _id: `chat:${userId}` },
    [
      {
        $set: {
          hits: {
            $filter: {
              input: { $ifNull: ['$hits', []] },
              cond: { $gt: ['$$this', from] }
            }
          }
        }
      },
      {
        $set: {
          allowed: { $lt: [{ $size: '$hits' }, CHAT_LIMIT.max] }
        }
      },
      {
        $set: {
          hits: {
            $cond: ['$allowed', { $concatArrays: ['$hits', [now]] }, '$hits']
          },
          updatedAt: now
        }
      }
    ],
    { upsert: true, new: true, updatePipeline: true }
  );
}

export async function chatRateLimit(req, res, next) {
  try {
    const userId = String(req.user._id);
    let doc;
    try {
      doc = await checkOnce(userId);
    } catch (err) {
      if (err && err.code === 11000) {
        doc = await checkOnce(userId);
      } else {
        throw err;
      }
    }
    if (!doc || !doc.allowed) {
      const oldest = doc?.hits?.[0] ? new Date(doc.hits[0]).getTime() : Date.now();
      const retryMs = Math.max(1000, CHAT_LIMIT.windowMs - (Date.now() - oldest));
      const retrySec = Math.ceil(retryMs / 1000);
      res.set('Retry-After', String(retrySec));
      return next(
        new AppError(429, 'RATE_LIMITED', `Slow down. Try again in ${retrySec} s.`)
      );
    }
    return next();
  } catch (err) {
    return next(err);
  }
}
