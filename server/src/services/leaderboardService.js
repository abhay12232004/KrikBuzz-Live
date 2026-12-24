import { LeaderboardEntry } from '../models/LeaderboardEntry.js';

export async function getLeaderboard(matchId, { limit = 50, userId = null } = {}) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
  const rows = await LeaderboardEntry.find({ matchId })
    .sort({ points: -1, exactCorrect: -1, lastPointsAt: 1, _id: 1 })
    .limit(safeLimit)
    .lean();

  const leaderboard = rows.map((row, idx) => ({
    rank: idx + 1,
    userId: String(row.userId),
    name: row.name,
    points: row.points || 0,
    exactCorrect: row.exactCorrect || 0
  }));

  let me = null;
  if (userId) {
    const found = leaderboard.find((r) => r.userId === String(userId));
    if (found) {
      me = found;
    } else {
      const myDoc = await LeaderboardEntry.findOne({ matchId, userId }).lean();
      if (myDoc) {
        const ahead = await LeaderboardEntry.countDocuments({
          matchId,
          $or: [
            { points: { $gt: myDoc.points } },
            { points: myDoc.points, exactCorrect: { $gt: myDoc.exactCorrect } },
            {
              points: myDoc.points,
              exactCorrect: myDoc.exactCorrect,
              lastPointsAt: { $lt: myDoc.lastPointsAt }
            }
          ]
        });
        me = {
          rank: ahead + 1,
          userId: String(myDoc.userId),
          name: myDoc.name,
          points: myDoc.points || 0,
          exactCorrect: myDoc.exactCorrect || 0
        };
      }
    }
  }

  return { leaderboard, me };
}

export async function getTopTen(matchId) {
  const { leaderboard } = await getLeaderboard(matchId, { limit: 10 });
  return leaderboard;
}
