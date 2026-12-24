import { Ball } from '../models/Ball.js';
import { formatOvers, calcRunRate } from './scoring.js';

export async function computeInningsStats(match, cycle, inningsNumber) {
  const balls = await Ball.find({
    matchId: match._id,
    cycle,
    innings: inningsNumber
  })
    .sort({ seq: 1 })
    .lean();

  if (balls.length === 0) {
    return { empty: true, ballsCount: 0 };
  }

  const batters = new Map();
  const bowlers = new Map();
  const extras = { wide: 0, noball: 0, bye: 0, legbye: 0, total: 0 };
  const overs = new Map();
  const fallOfWickets = [];
  let fours = 0;
  let sixes = 0;
  let totalRuns = 0;
  let totalWickets = 0;
  let legalBalls = 0;

  for (const b of balls) {
    const batRuns = b.runs?.bat || 0;
    const extRuns = b.runs?.extras || 0;
    const tot = b.runs?.total || 0;
    totalRuns += tot;
    if (b.isLegal) legalBalls += 1;
    if (batRuns === 4) fours += 1;
    if (batRuns === 6) sixes += 1;

    if (b.extraType && extras[b.extraType] !== undefined) {
      extras[b.extraType] += extRuns;
      extras.total += extRuns;
    }

    // Batter stats
    const bat = batters.get(b.strikerId) || {
      id: b.strikerId,
      name: b.strikerName,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0
    };
    bat.runs += batRuns;
    if (b.extraType !== 'wide') bat.balls += 1;
    if (batRuns === 4) bat.fours += 1;
    if (batRuns === 6) bat.sixes += 1;
    batters.set(b.strikerId, bat);

    // Bowler stats
    const bowl = bowlers.get(b.bowlerId) || {
      id: b.bowlerId,
      name: b.bowlerName,
      legalBalls: 0,
      runs: 0,
      wickets: 0
    };
    if (b.isLegal) bowl.legalBalls += 1;
    if (b.extraType !== 'bye' && b.extraType !== 'legbye') {
      bowl.runs += tot;
    }
    if (b.wicket && b.wicket.type !== 'run_out') {
      bowl.wickets += 1;
    }
    bowlers.set(b.bowlerId, bowl);

    // Over breakdown
    const ov = overs.get(b.over) || { over: b.over, runs: 0, wickets: 0, legalBalls: 0 };
    ov.runs += tot;
    if (b.isLegal) ov.legalBalls += 1;
    if (b.wicket) {
      ov.wickets += 1;
      totalWickets += 1;
      fallOfWickets.push({
        wicketNo: totalWickets,
        playerOut: b.wicket.playerOutName,
        type: b.wicket.type,
        score: `${totalRuns}/${totalWickets}`,
        label: b.label
      });
    }
    overs.set(b.over, ov);
  }

  const batterList = [...batters.values()].sort((a, b) => b.runs - a.runs || a.balls - b.balls);
  const bowlerList = [...bowlers.values()]
    .map((b) => ({
      ...b,
      overs: formatOvers(b.legalBalls),
      economy: calcRunRate(b.runs, b.legalBalls)
    }))
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs);

  const completedOvers = [...overs.values()].filter((o) => o.legalBalls === 6).sort((a, b) => a.over - b.over);
  const lastCompleteOver = completedOvers[completedOvers.length - 1] || null;
  const allOvers = [...overs.values()].sort((a, b) => b.runs + 10 * b.wickets - (a.runs + 10 * a.wickets));
  const turningPointOver = allOvers[0] || null;

  return {
    empty: false,
    ballsCount: balls.length,
    cycle,
    innings: inningsNumber,
    runs: totalRuns,
    wickets: totalWickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: calcRunRate(totalRuns, legalBalls),
    fours,
    sixes,
    extras,
    batters: batterList,
    bowlers: bowlerList,
    lastCompleteOver,
    turningPointOver,
    fallOfWickets,
    lastBall: balls[balls.length - 1]
  };
}
