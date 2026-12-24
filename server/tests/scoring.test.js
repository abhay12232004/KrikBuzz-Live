import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDelivery,
  calcRunRate,
  createInningsState,
  formatOvers,
  runsToBucket,
  scorePrediction
} from '../src/services/scoring.js';

function baseMatch(overrides = {}) {
  const innings = createInningsState({
    number: 1,
    battingTeam: 'MUM',
    bowlingTeam: 'DEL',
    target: null
  });
  return { cycle: 1, oversPerInnings: 5, innings, ...overrides };
}

describe('scoring.js', () => {
  it('formats overs from legal balls only (31 legal balls = 5.1)', () => {
    assert.equal(formatOvers(0), '0.0');
    assert.equal(formatOvers(5), '0.5');
    assert.equal(formatOvers(6), '1.0');
    assert.equal(formatOvers(31), '5.1');
  });

  it('calculates run rate correctly (not decimal overs)', () => {
    // 124 runs in 11.1 overs (67 legal balls) = 124 * 6 / 67 = 11.10
    assert.equal(calcRunRate(124, 67), 11.1);
    assert.equal(calcRunRate(0, 0), 0);
  });

  it('handles dot, 1, 2, 3, 4, 6 and strike rotation', () => {
    let m = baseMatch();
    const startStriker = m.innings.strikerId;
    const startNonStriker = m.innings.nonStrikerId;

    // 1 run swaps strike
    let res = applyDelivery(m, { batRuns: 1 });
    assert.equal(res.state.runs, 1);
    assert.equal(res.state.legalBalls, 1);
    assert.equal(res.state.strikerId, startNonStriker);
    assert.equal(res.state.nonStrikerId, startStriker);
    assert.equal(res.ball.label, '0.1');

    // 2 runs keeps strike
    m = { ...m, innings: res.state };
    res = applyDelivery(m, { batRuns: 2 });
    assert.equal(res.state.runs, 3);
    assert.equal(res.state.strikerId, startNonStriker);
    assert.equal(res.ball.label, '0.2');

    // 3 runs swaps strike
    m = { ...m, innings: res.state };
    res = applyDelivery(m, { batRuns: 3 });
    assert.equal(res.state.runs, 6);
    assert.equal(res.state.strikerId, startStriker);

    // 4 runs increments fours
    m = { ...m, innings: res.state };
    res = applyDelivery(m, { batRuns: 4 });
    assert.equal(res.state.runs, 10);
    assert.equal(res.state.batters[startStriker].fours, 1);

    // 6 runs increments sixes
    m = { ...m, innings: res.state };
    res = applyDelivery(m, { batRuns: 6 });
    assert.equal(res.state.runs, 16);
    assert.equal(res.state.batters[startStriker].sixes, 1);
    assert.equal(res.state.legalBalls, 5);

    // 6th legal ball (dot) completes over, swaps strike, changes bowler
    m = { ...m, innings: res.state };
    const oldBowler = m.innings.bowlerId;
    res = applyDelivery(m, { batRuns: 0 });
    assert.equal(res.events.overCompleted, true);
    assert.equal(res.state.legalBalls, 6);
    assert.equal(res.state.strikerId, startNonStriker);
    assert.notEqual(res.state.bowlerId, oldBowler);
    assert.equal(res.ball.label, '0.6');
    assert.equal(res.ball.scoreAfter.overs, '1.0');
  });

  it('handles wide without incrementing legalBalls or batter balls', () => {
    const m = baseMatch();
    const res = applyDelivery(m, { extraType: 'wide', extraRuns: 0 });
    assert.equal(res.ball.isLegal, false);
    assert.equal(res.state.legalBalls, 0);
    assert.equal(res.state.runs, 1);
    assert.equal(res.state.batters[m.innings.strikerId].balls, 0);
    assert.equal(res.state.bowlers[m.innings.bowlerId].runs, 1);
    assert.equal(res.ball.label, '0.1');
  });

  it('handles wide with odd extra runs swapping strike', () => {
    const m = baseMatch();
    const res = applyDelivery(m, { extraType: 'wide', extraRuns: 1 });
    assert.equal(res.state.runs, 2);
    assert.equal(res.state.strikerId, m.innings.nonStrikerId);
  });

  it('handles no-ball and free hit rules', () => {
    let m = baseMatch();
    // No-ball with 1 run off bat
    let res = applyDelivery(m, { extraType: 'noball', batRuns: 1 });
    assert.equal(res.ball.isLegal, false);
    assert.equal(res.state.legalBalls, 0);
    assert.equal(res.state.runs, 2);
    assert.equal(res.state.freeHit, true);
    assert.equal(res.state.batters[m.innings.strikerId].balls, 1);
    assert.equal(res.state.strikerId, m.innings.nonStrikerId);

    // Wide keeps free hit active
    m = { ...m, innings: res.state };
    res = applyDelivery(m, { extraType: 'wide', extraRuns: 0 });
    assert.equal(res.state.freeHit, true);

    // Bowled on free hit does NOT count as wicket
    m = { ...m, innings: res.state };
    res = applyDelivery(m, { batRuns: 0, wicket: { type: 'bowled' } });
    assert.equal(res.state.wickets, 0);
    assert.equal(res.ball.wicket, null);
    assert.equal(res.state.freeHit, false);
    assert.equal(res.state.legalBalls, 1);
  });

  it('handles run_out on free hit and does not credit bowler', () => {
    let m = baseMatch();
    m.innings.freeHit = true;
    const bowlerBefore = m.innings.bowlerId;
    const res = applyDelivery(m, {
      batRuns: 0,
      wicket: { type: 'run_out', outRole: 'striker' }
    });
    assert.equal(res.state.wickets, 1);
    assert.equal(res.ball.wicket.type, 'run_out');
    assert.equal(res.state.bowlers[bowlerBefore].wickets, 0);
  });

  it('handles bye and legbye without charging bowler runs', () => {
    const m = baseMatch();
    const res = applyDelivery(m, { extraType: 'legbye', extraRuns: 1 });
    assert.equal(res.ball.isLegal, true);
    assert.equal(res.state.legalBalls, 1);
    assert.equal(res.state.runs, 1);
    assert.equal(res.state.bowlers[m.innings.bowlerId].runs, 0);
    assert.equal(res.state.batters[m.innings.strikerId].balls, 1);
    assert.equal(res.state.strikerId, m.innings.nonStrikerId);
  });

  it('ends innings 1 at 5 overs and innings 2 when target reached', () => {
    let m = baseMatch();
    for (let i = 0; i < 30; i += 1) {
      const res = applyDelivery(m, { batRuns: 1 });
      m = { ...m, innings: res.state };
    }
    assert.equal(m.innings.completed, true);
    assert.equal(m.innings.legalBalls, 30);
    assert.equal(m.innings.runs, 30);

    // Innings 2 chasing 31
    let m2 = {
      cycle: 1,
      oversPerInnings: 5,
      innings: createInningsState({
        number: 2,
        battingTeam: 'DEL',
        bowlingTeam: 'MUM',
        target: 31
      })
    };
    for (let i = 0; i < 6; i += 1) {
      const res = applyDelivery(m2, { batRuns: 6 });
      m2 = { ...m2, innings: res.state };
      if (res.events.inningsEnded) break;
    }
    assert.equal(m2.innings.completed, true);
    assert.equal(m2.innings.runs, 36);
  });

  it('ends innings on 10 wickets', () => {
    let m = baseMatch();
    for (let i = 0; i < 10; i += 1) {
      const res = applyDelivery(m, { wicket: { type: 'bowled' } });
      m = { ...m, innings: res.state };
    }
    assert.equal(m.innings.completed, true);
    assert.equal(m.innings.wickets, 10);
  });

  it('maps buckets and prediction scoring table (10, 3, 0)', () => {
    assert.equal(runsToBucket(0), '0-5');
    assert.equal(runsToBucket(5), '0-5');
    assert.equal(runsToBucket(6), '6-10');
    assert.equal(runsToBucket(10), '6-10');
    assert.equal(runsToBucket(11), '11+');

    assert.deepEqual(scorePrediction('0-5', '0-5'), { points: 10, exact: true });
    assert.deepEqual(scorePrediction('0-5', '6-10'), { points: 3, exact: false });
    assert.deepEqual(scorePrediction('0-5', '11+'), { points: 0, exact: false });
    assert.deepEqual(scorePrediction('6-10', '0-5'), { points: 3, exact: false });
    assert.deepEqual(scorePrediction('6-10', '6-10'), { points: 10, exact: true });
    assert.deepEqual(scorePrediction('6-10', '11+'), { points: 3, exact: false });
    assert.deepEqual(scorePrediction('11+', '0-5'), { points: 0, exact: false });
    assert.deepEqual(scorePrediction('11+', '6-10'), { points: 3, exact: false });
    assert.deepEqual(scorePrediction('11+', '11+'), { points: 10, exact: true });
  });
});
