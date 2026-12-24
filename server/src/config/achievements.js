export const ACHIEVEMENTS = [
  { code: 'KING', title: 'Prediction King', threshold: 5 },
  { code: 'MASTER', title: 'Prediction Master', threshold: 20 },
  { code: 'CHAMPION', title: 'Cricket Champion', threshold: 100 },
  { code: 'LEGEND', title: 'Prediction Legend', threshold: 500 },
  { code: 'ORACLE', title: 'Cricket Oracle', threshold: 1000 }
];

export function getHighestTitle(unlockedCodes = []) {
  const set = new Set(unlockedCodes);
  let highest = null;
  for (const a of ACHIEVEMENTS) {
    if (set.has(a.code)) highest = a.title;
  }
  return highest || 'New predictor';
}
