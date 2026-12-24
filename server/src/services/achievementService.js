import { User } from '../models/User.js';
import { ACHIEVEMENTS } from '../config/achievements.js';

export async function checkAndUnlockAchievements(userId, session = null) {
  const user = await User.findById(userId).session(session);
  if (!user) return [];

  const exact = user.stats?.exactCorrect || 0;
  const unlocked = [];

  for (const badge of ACHIEVEMENTS) {
    if (exact >= badge.threshold) {
      const now = new Date();
      const res = await User.updateOne(
        { _id: userId, 'achievements.code': { $ne: badge.code } },
        { $push: { achievements: { code: badge.code, unlockedAt: now } } },
        session ? { session } : {}
      );
      if (res.modifiedCount > 0) {
        unlocked.push({
          code: badge.code,
          title: badge.title,
          unlockedAt: now.toISOString()
        });
      }
    }
  }

  return unlocked;
}

export function buildAchievementsView(user) {
  const exact = user.stats?.exactCorrect || 0;
  const map = new Map((user.achievements || []).map((a) => [a.code, a.unlockedAt]));
  const items = ACHIEVEMENTS.map((a) => {
    const unlockedAt = map.get(a.code) || null;
    return {
      code: a.code,
      title: a.title,
      threshold: a.threshold,
      unlocked: Boolean(unlockedAt),
      unlockedAt: unlockedAt instanceof Date ? unlockedAt.toISOString() : unlockedAt,
      progress: Math.min(exact, a.threshold)
    };
  });
  const next = items.find((i) => !i.unlocked) || null;
  return { achievements: items, next };
}
