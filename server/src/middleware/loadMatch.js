import { Match } from '../models/Match.js';
import { AppError } from '../utils/AppError.js';

const EXISTS_TTL_MS = 30_000;
const knownMatchIds = new Map();

export async function loadMatch(req, _res, next) {
  try {
    const match = await Match.findById(req.params.id).lean();
    if (!match) {
      knownMatchIds.delete(req.params.id);
      return next(new AppError(404, 'NOT_FOUND', 'Match not found'));
    }
    knownMatchIds.set(match._id, Date.now() + EXISTS_TTL_MS);
    req.match = match;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function loadMatchExists(req, _res, next) {
  try {
    const id = req.params.id;
    const expiresAt = knownMatchIds.get(id);
    if (expiresAt && expiresAt > Date.now()) {
      req.match = { _id: id };
      return next();
    }
    const exists = await Match.exists({ _id: id });
    if (!exists) {
      knownMatchIds.delete(id);
      return next(new AppError(404, 'NOT_FOUND', 'Match not found'));
    }
    knownMatchIds.set(id, Date.now() + EXISTS_TTL_MS);
    req.match = { _id: id };
    return next();
  } catch (err) {
    return next(err);
  }
}
