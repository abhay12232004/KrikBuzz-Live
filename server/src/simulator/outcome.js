// Outcome weights from BACKEND_ARCHITECTURE.md section 7:
// dot .30, 1 .30, 2 .09, 3 .01, 4 .12, 6 .06, wicket .05, wide .04, no-ball .02, leg bye .01
const WICKET_TYPES = ['bowled', 'caught', 'lbw', 'stumped', 'run_out'];

export function generateRandomDelivery(isFreeHit = false) {
  const r = Math.random();
  if (r < 0.30) return { batRuns: 0, extraType: null, extraRuns: 0, wicket: null };
  if (r < 0.60) return { batRuns: 1, extraType: null, extraRuns: 0, wicket: null };
  if (r < 0.69) return { batRuns: 2, extraType: null, extraRuns: 0, wicket: null };
  if (r < 0.70) return { batRuns: 3, extraType: null, extraRuns: 0, wicket: null };
  if (r < 0.82) return { batRuns: 4, extraType: null, extraRuns: 0, wicket: null };
  if (r < 0.88) return { batRuns: 6, extraType: null, extraRuns: 0, wicket: null };
  if (r < 0.93) {
    if (isFreeHit) {
      // On a free hit only run out is possible; make most free hits safe
      if (Math.random() < 0.3) {
        return { batRuns: 1, extraType: null, extraRuns: 0, wicket: { type: 'run_out', outRole: 'striker' } };
      }
      return { batRuns: 4, extraType: null, extraRuns: 0, wicket: null };
    }
    const wType = WICKET_TYPES[Math.floor(Math.random() * WICKET_TYPES.length)];
    return { batRuns: 0, extraType: null, extraRuns: 0, wicket: { type: wType, outRole: 'striker' } };
  }
  if (r < 0.97) {
    return { batRuns: 0, extraType: 'wide', extraRuns: 0, wicket: null };
  }
  if (r < 0.99) {
    const nbBat = Math.random() < 0.5 ? 0 : Math.random() < 0.8 ? 1 : 4;
    return { batRuns: nbBat, extraType: 'noball', extraRuns: 0, wicket: null };
  }
  return { batRuns: 0, extraType: 'legbye', extraRuns: 1, wicket: null };
}
