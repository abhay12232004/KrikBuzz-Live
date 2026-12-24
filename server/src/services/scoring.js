import { getBowlerIds, getPlayerName, TEAMS } from '../config/teams.js';
import { POINTS } from '../config/constants.js';

export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatOvers(legalBalls) {
  const safe = Math.max(0, Math.floor(legalBalls || 0));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

export function calcRunRate(runs, legalBalls) {
  if (!legalBalls || legalBalls <= 0) return 0;
  return round2((runs * 6) / legalBalls);
}

export function runsToBucket(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function scorePrediction(predictedBucket, actualBucket) {
  if (predictedBucket === actualBucket) {
    return { points: POINTS.EXACT, exact: true };
  }
  const order = { '0-5': 0, '6-10': 1, '11+': 2 };
  const diff = Math.abs(order[predictedBucket] - order[actualBucket]);
  if (diff === 1) {
    return { points: POINTS.NEAR, exact: false };
  }
  return { points: POINTS.MISS, exact: false };
}

export function createInitialBatter() {
  return { runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
}

export function createInitialBowler() {
  return { legalBalls: 0, runs: 0, wickets: 0 };
}

export function createInningsState({
  number,
  battingTeam,
  bowlingTeam,
  target = null
}) {
  const batPlayers = TEAMS[battingTeam].players;
  const bowlIds = getBowlerIds(bowlingTeam);
  const strikerId = batPlayers[0].id;
  const nonStrikerId = batPlayers[1].id;
  const bowlerId = bowlIds[0];

  return {
    number,
    battingTeam,
    bowlingTeam,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    target,
    strikerId,
    nonStrikerId,
    bowlerId,
    previousBowlerId: null,
    nextBatterIndex: 2,
    freeHit: false,
    batters: {
      [strikerId]: createInitialBatter(),
      [nonStrikerId]: createInitialBatter()
    },
    bowlers: {
      [bowlerId]: createInitialBowler()
    },
    completed: false
  };
}

export function pickNextBowler(bowlingTeam, previousBowlerId, bowlersMap, oversPerInnings) {
  const maxLegalBalls = oversPerInnings <= 5 ? 12 : Math.ceil(oversPerInnings / 2) * 6;
  const pool = getBowlerIds(bowlingTeam);
  const eligible = pool.filter((id) => {
    if (id === previousBowlerId) return false;
    const stats = bowlersMap[id];
    const bowled = stats ? stats.legalBalls : 0;
    return bowled < maxLegalBalls;
  });
  if (eligible.length > 0) {
    // Prefer bowler with fewest legal balls so bowling rotates naturally
    eligible.sort((a, b) => {
      const ba = bowlersMap[a]?.legalBalls || 0;
      const bb = bowlersMap[b]?.legalBalls || 0;
      return ba - bb;
    });
    return eligible[0];
  }
  // Fallback if somehow exhausted (should not happen with 5 bowlers and 5 overs)
  const fallback = pool.filter((id) => id !== previousBowlerId);
  return fallback[0] || pool[0];
}

export function buildScoreAfter(innings, cycle, oversPerInnings) {
  const strikerStats = innings.batters[innings.strikerId] || createInitialBatter();
  const nonStrikerStats = innings.batters[innings.nonStrikerId] || createInitialBatter();
  const bowlerStats = innings.bowlers[innings.bowlerId] || createInitialBowler();
  const maxLegalBalls = oversPerInnings * 6;

  return {
    cycle,
    innings: innings.number,
    battingTeam: innings.battingTeam,
    bowlingTeam: innings.bowlingTeam,
    runs: innings.runs,
    wickets: innings.wickets,
    legalBalls: innings.legalBalls,
    overs: formatOvers(innings.legalBalls),
    runRate: calcRunRate(innings.runs, innings.legalBalls),
    target: innings.target ?? null,
    ballsRemaining: Math.max(0, maxLegalBalls - innings.legalBalls),
    striker: {
      id: innings.strikerId,
      name: getPlayerName(innings.battingTeam, innings.strikerId),
      runs: strikerStats.runs,
      balls: strikerStats.balls,
      fours: strikerStats.fours,
      sixes: strikerStats.sixes
    },
    nonStriker: {
      id: innings.nonStrikerId,
      name: getPlayerName(innings.battingTeam, innings.nonStrikerId),
      runs: nonStrikerStats.runs,
      balls: nonStrikerStats.balls,
      fours: nonStrikerStats.fours,
      sixes: nonStrikerStats.sixes
    },
    bowler: {
      id: innings.bowlerId,
      name: getPlayerName(innings.bowlingTeam, innings.bowlerId),
      overs: formatOvers(bowlerStats.legalBalls),
      runs: bowlerStats.runs,
      wickets: bowlerStats.wickets
    },
    inningsComplete: Boolean(innings.completed)
  };
}

/**
 * Pure cricket scoring engine.
 * @param {object} matchState { cycle, oversPerInnings, innings }
 * @param {object} delivery {
 *   batRuns?: number,
 *   extraType?: 'wide' | 'noball' | 'bye' | 'legbye' | null,
 *   extraRuns?: number, // additional runs on wide/bye/legbye (excluding the 1 penalty run on wide/noball)
 *   wicket?: { type: 'bowled'|'caught'|'lbw'|'stumped'|'run_out', outRole?: 'striker'|'nonStriker' } | null
 * }
 * @returns {{ state: object, ball: object, events: object }}
 */
export function applyDelivery(matchState, delivery = {}) {
  const { cycle, oversPerInnings } = matchState;
  const src = matchState.innings;

  // Deep clone the innings state so applyDelivery stays completely pure
  const state = {
    ...src,
    batters: Object.fromEntries(
      Object.entries(src.batters || {}).map(([k, v]) => [k, { ...v }])
    ),
    bowlers: Object.fromEntries(
      Object.entries(src.bowlers || {}).map(([k, v]) => [k, { ...v }])
    )
  };

  if (!state.batters[state.strikerId]) state.batters[state.strikerId] = createInitialBatter();
  if (!state.batters[state.nonStrikerId]) state.batters[state.nonStrikerId] = createInitialBatter();
  if (!state.bowlers[state.bowlerId]) state.bowlers[state.bowlerId] = createInitialBowler();

  const legalBefore = state.legalBalls;
  const over = Math.floor(legalBefore / 6) + 1;
  const ballInOverBefore = legalBefore % 6;
  const label = `${over - 1}.${ballInOverBefore + 1}`;
  const isFirstBallOfOver = ballInOverBefore === 0 && !state.completed;
  const isFreeHit = Boolean(state.freeHit);

  const extraType = delivery.extraType || null;
  let batRuns = Number(delivery.batRuns || 0);
  let extraPenalty = 0;
  let isLegal = true;
  let batterBallCount = 1;
  let bowlerRuns = 0;
  let swapStrikeForRuns = false;
  let nextFreeHit = false;

  if (extraType === 'wide') {
    const k = Number(delivery.extraRuns || 0);
    batRuns = 0;
    extraPenalty = 1 + k;
    isLegal = false;
    batterBallCount = 0;
    bowlerRuns = 1 + k;
    swapStrikeForRuns = k % 2 === 1;
    nextFreeHit = isFreeHit; // free hit carries through wides
  } else if (extraType === 'noball') {
    const n = batRuns;
    extraPenalty = 1;
    isLegal = false;
    batterBallCount = 1;
    bowlerRuns = 1 + n;
    swapStrikeForRuns = n === 1 || n === 3;
    nextFreeHit = true;
  } else if (extraType === 'bye' || extraType === 'legbye') {
    const k = Number(delivery.extraRuns || 0);
    batRuns = 0;
    extraPenalty = k;
    isLegal = true;
    batterBallCount = 1;
    bowlerRuns = 0;
    swapStrikeForRuns = k % 2 === 1;
    nextFreeHit = false;
  } else {
    // Normal delivery
    extraPenalty = 0;
    isLegal = true;
    batterBallCount = 1;
    bowlerRuns = batRuns;
    swapStrikeForRuns = batRuns === 1 || batRuns === 3;
    nextFreeHit = false;
  }

  const totalRuns = batRuns + extraPenalty;
  const strikerIdBefore = state.strikerId;
  const nonStrikerIdBefore = state.nonStrikerId;
  const bowlerIdBefore = state.bowlerId;

  // Update runs & stats
  state.runs += totalRuns;
  const batter = state.batters[strikerIdBefore];
  batter.balls += batterBallCount;
  batter.runs += batRuns;
  if (batRuns === 4) batter.fours += 1;
  if (batRuns === 6) batter.sixes += 1;

  const bowler = state.bowlers[bowlerIdBefore];
  bowler.runs += bowlerRuns;

  if (isLegal) {
    state.legalBalls += 1;
    bowler.legalBalls += 1;
  }

  // Handle wicket (on free hit only run_out is valid; bowled/caught/lbw/stumped on wide/noball follow rules)
  let wicketRecord = null;
  if (delivery.wicket && delivery.wicket.type) {
    const wType = delivery.wicket.type;
    const allowedOnFreeHit = wType === 'run_out';
    const validForExtra =
      extraType === null ||
      wType === 'run_out' ||
      (extraType === 'wide' && wType === 'stumped') ||
      extraType === 'bye' ||
      extraType === 'legbye';

    if ((!isFreeHit || allowedOnFreeHit) && validForExtra) {
      const outRole = delivery.wicket.outRole === 'nonStriker' ? 'nonStriker' : 'striker';
      const playerOutId = outRole === 'nonStriker' ? nonStrikerIdBefore : strikerIdBefore;
      const playerOutName = getPlayerName(state.battingTeam, playerOutId);

      state.wickets += 1;
      if (state.batters[playerOutId]) state.batters[playerOutId].out = true;
      if (wType !== 'run_out') {
        bowler.wickets += 1;
      }

      wicketRecord = {
        type: wType,
        playerOutId,
        playerOutName
      };

      // Bring in new batter at the out batter's end if wickets < 10
      const batPlayers = TEAMS[state.battingTeam].players;
      if (state.wickets < 10 && state.nextBatterIndex < batPlayers.length) {
        const nextId = batPlayers[state.nextBatterIndex].id;
        state.nextBatterIndex += 1;
        state.batters[nextId] = createInitialBatter();
        if (outRole === 'striker') {
          state.strikerId = nextId;
        } else {
          state.nonStrikerId = nextId;
        }
      }
    }
  }

  // Strike change for runs
  if (swapStrikeForRuns) {
    const tmp = state.strikerId;
    state.strikerId = state.nonStrikerId;
    state.nonStrikerId = tmp;
  }

  state.freeHit = nextFreeHit;

  // Check innings completion
  const maxLegalBalls = oversPerInnings * 6;
  const reachedTarget = state.number === 2 && state.target != null && state.runs >= state.target;
  const allOut = state.wickets >= 10;
  const oversDone = state.legalBalls >= maxLegalBalls;
  const overCompleted = isLegal && state.legalBalls % 6 === 0;

  if (reachedTarget || allOut || oversDone) {
    state.completed = true;
  }

  // End of over: swap ends and change bowler (only if innings continues)
  let bowlerChangedTo = null;
  if (overCompleted && !state.completed) {
    const tmp = state.strikerId;
    state.strikerId = state.nonStrikerId;
    state.nonStrikerId = tmp;
    state.previousBowlerId = state.bowlerId;
    const nextBowler = pickNextBowler(
      state.bowlingTeam,
      state.previousBowlerId,
      state.bowlers,
      oversPerInnings
    );
    state.bowlerId = nextBowler;
    if (!state.bowlers[nextBowler]) state.bowlers[nextBowler] = createInitialBowler();
    bowlerChangedTo = nextBowler;
  }

  const scoreAfter = buildScoreAfter(state, cycle, oversPerInnings);

  const ball = {
    cycle,
    innings: state.number,
    over,
    label,
    isLegal,
    isFreeHit,
    strikerId: strikerIdBefore,
    strikerName: getPlayerName(state.battingTeam, strikerIdBefore),
    nonStrikerId: nonStrikerIdBefore,
    bowlerId: bowlerIdBefore,
    bowlerName: getPlayerName(state.bowlingTeam, bowlerIdBefore),
    runs: {
      bat: batRuns,
      extras: extraPenalty,
      total: totalRuns
    },
    extraType,
    wicket: wicketRecord,
    scoreAfter
  };

  const events = {
    isFirstBallOfOver,
    overCompleted,
    inningsEnded: state.completed,
    reason: reachedTarget
      ? 'target_reached'
      : allOut
        ? 'all_out'
        : oversDone
          ? 'overs_completed'
          : null,
    overNumber: over,
    bowlerChangedTo
  };

  return { state, ball, events };
}
