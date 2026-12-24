import { Prediction } from '../models/Prediction.js';
import { getHighestTitle } from '../config/achievements.js';
import { buildAchievementsView } from '../services/achievementService.js';
import { serializeUser, serializePrediction } from '../utils/serialize.js';

export async function getMe(req, res) {
  const user = req.user;
  const total = user.stats?.totalPredictions || 0;
  const exact = user.stats?.exactCorrect || 0;
  const points = user.stats?.totalPoints || 0;
  const accuracy = total > 0 ? Math.round((exact / total) * 1000) / 10 : 0;

  const historyDocs = await Prediction.find({ userId: user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const unlockedCodes = (user.achievements || []).map((a) => a.code);

  return res.status(200).json({
    user: serializeUser(user),
    stats: {
      totalPredictions: total,
      exactCorrect: exact,
      totalPoints: points,
      accuracy
    },
    title: getHighestTitle(unlockedCodes),
    history: historyDocs.map(serializePrediction)
  });
}

export async function getMyAchievements(req, res) {
  const view = buildAchievementsView(req.user);
  return res.status(200).json(view);
}
