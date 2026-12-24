import { Prediction } from '../models/Prediction.js';
import { submitPrediction } from '../services/predictionService.js';
import { getLeaderboard } from '../services/leaderboardService.js';
import { serializePrediction } from '../utils/serialize.js';

export async function createPrediction(req, res) {
  const { innings, over, bucket } = req.validatedBody;
  const prediction = await submitPrediction({
    userId: req.user._id,
    matchId: req.match._id,
    innings,
    over,
    bucket
  });
  return res.status(201).json({ prediction });
}

export async function getMyPredictions(req, res) {
  const docs = await Prediction.find({ userId: req.user._id, matchId: req.match._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  return res.status(200).json({ predictions: docs.map(serializePrediction) });
}

export async function listLeaderboard(req, res) {
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const result = await getLeaderboard(req.match._id, {
    limit,
    userId: req.user ? req.user._id : null
  });
  return res.status(200).json(result);
}
