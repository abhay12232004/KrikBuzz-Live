import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { PredictionWindow } from '../models/PredictionWindow.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { buildScoreAfter, formatOvers } from '../services/scoring.js';
import { serializeBall } from '../utils/serialize.js';
import { AppError } from '../utils/AppError.js';

export async function listMatches(_req, res) {
  const docs = await Match.find()
    .select('title simulator.status teams innings.battingTeam innings.runs innings.wickets innings.legalBalls lastSeq')
    .lean();
  const matches = docs.map((m) => ({
    id: m._id,
    title: m.title,
    status: m.simulator?.status === 'running' ? 'live' : 'paused',
    teams: m.teams,
    score: {
      battingTeam: m.innings?.battingTeam || m.teams?.[0]?.code,
      runs: m.innings?.runs || 0,
      wickets: m.innings?.wickets || 0,
      overs: formatOvers(m.innings?.legalBalls || 0)
    },
    lastSeq: m.lastSeq || 0
  }));
  return res.status(200).json({ matches });
}

export async function getMatchDetail(req, res) {
  const m = req.match;
  const [recentDocs, openWindow] = await Promise.all([
    Ball.find({ matchId: m._id })
      .sort({ seq: -1 })
      .limit(30)
      .lean(),
    PredictionWindow.findOne({
      matchId: m._id,
      status: 'open'
    })
      .sort({ cycle: -1, innings: -1, over: 1 })
      .lean()
  ]);
  const recentBalls = recentDocs.reverse().map(serializeBall);

  const scoreboard = buildScoreAfter(m.innings, m.cycle, m.oversPerInnings);

  return res.status(200).json({
    match: {
      id: m._id,
      title: m.title,
      status: m.simulator?.status === 'running' ? 'live' : 'paused',
      teams: m.teams,
      oversPerInnings: m.oversPerInnings,
      cycle: m.cycle
    },
    scoreboard,
    recentBalls,
    lastSeq: m.lastSeq || 0,
    predictionWindow: openWindow
      ? {
          cycle: openWindow.cycle,
          innings: openWindow.innings,
          over: openWindow.over,
          status: openWindow.status
        }
      : null
  });
}

export async function getBallsSince(req, res) {
  const sinceRaw = req.query.since !== undefined ? Number(req.query.since) : 0;
  const limitRaw = req.query.limit !== undefined ? Number(req.query.limit) : 1000;

  if (!Number.isInteger(sinceRaw) || sinceRaw < 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'since must be a non-negative integer');
  }
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 1000) {
    throw new AppError(400, 'VALIDATION_ERROR', 'limit must be between 1 and 1000');
  }

  const docs = await Ball.find({ matchId: req.match._id, seq: { $gt: sinceRaw } })
    .sort({ seq: 1 })
    .limit(limitRaw + 1)
    .lean();

  const hasMore = docs.length > limitRaw;
  const sliced = hasMore ? docs.slice(0, limitRaw) : docs;

  return res.status(200).json({
    balls: sliced.map(serializeBall),
    hasMore,
    lastSeq: req.match.lastSeq || 0
  });
}

export async function getBallsBefore(req, res) {
  const seqRaw = req.query.seq !== undefined ? Number(req.query.seq) : req.match.lastSeq + 1;
  const limitRaw = req.query.limit !== undefined ? Number(req.query.limit) : 30;

  if (!Number.isInteger(seqRaw) || seqRaw < 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'seq must be a non-negative integer');
  }
  const safeLimit = Math.max(1, Math.min(60, Number.isInteger(limitRaw) ? limitRaw : 30));

  const docs = await Ball.find({ matchId: req.match._id, seq: { $lt: seqRaw } })
    .sort({ seq: -1 })
    .limit(safeLimit + 1)
    .lean();

  const hasMore = docs.length > safeLimit;
  const sliced = (hasMore ? docs.slice(0, safeLimit) : docs).reverse();

  return res.status(200).json({
    balls: sliced.map(serializeBall),
    hasMore
  });
}

export async function getSummaries(req, res) {
  const docs = await InningsSummary.find({ matchId: req.match._id })
    .sort({ createdAt: -1 })
    .limit(2)
    .lean();
  const summaries = docs.map((s) => ({
    cycle: s.cycle,
    innings: s.innings,
    highlights: s.highlights,
    source: s.source,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt
  }));
  return res.status(200).json({ summaries });
}
