import { Match } from '../models/Match.js';
import { AppError } from '../utils/AppError.js';

export async function loadMatch(req, _res, next) {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) {
      return next(new AppError(404, 'NOT_FOUND', 'Match not found'));
    }
    req.match = match;
    return next();
  } catch (err) {
    return next(err);
  }
}
