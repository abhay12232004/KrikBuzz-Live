import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { Prediction } from '../src/models/Prediction.js';
import { PredictionWindow } from '../src/models/PredictionWindow.js';
import { LeaderboardEntry } from '../src/models/LeaderboardEntry.js';
import { createInningsState } from '../src/services/scoring.js';
import { evaluateWindow, voidOpenWindowsAndPredictions } from '../src/services/predictionService.js';
import { checkAndUnlockAchievements } from '../src/services/achievementService.js';
import { TEAMS } from '../src/config/teams.js';

describe('M4 predictions & A1 achievements (real Atlas DB)', () => {
  const app = createApp();
  const matchId = `test_m4_${Date.now()}`;
  const users = [];

  async function makeFan(label) {
    const email = `m4_${label}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@krikbuzz.test`;
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: `Fan ${label}`, email, password: 'Password123!' });
    assert.equal(res.status, 201);
    users.push(res.body.user.id);
    return { id: res.body.user.id, token: res.body.token };
  }

  let fExact, fNear, fMiss;

  before(async () => {
    await connectDb();
    await Match.create({
      _id: matchId,
      title: 'Test Match M4',
      teams: [
        { code: TEAMS.MUM.code, name: TEAMS.MUM.name },
        { code: TEAMS.DEL.code, name: TEAMS.DEL.name }
      ],
      oversPerInnings: 5,
      cycle: 1,
      innings: createInningsState({ number: 1, battingTeam: 'MUM', bowlingTeam: 'DEL' }),
      lastSeq: 0,
      simulator: { status: 'stopped' }
    });
    await PredictionWindow.create({ matchId, cycle: 1, innings: 1, over: 1, status: 'open', entries: 0 });
    await PredictionWindow.create({ matchId, cycle: 1, innings: 1, over: 2, status: 'open', entries: 0 });
    fExact = await makeFan('Exact');
    fNear = await makeFan('Near');
    fMiss = await makeFan('Miss');
  });

  after(async () => {
    await Prediction.deleteMany({ matchId });
    await PredictionWindow.deleteMany({ matchId });
    await LeaderboardEntry.deleteMany({ matchId });
    await User.deleteMany({ _id: { $in: users } });
    await Match.deleteOne({ _id: matchId });
    await disconnectDb();
  });

  it('allows open prediction (201) and rejects duplicate (409 ALREADY_PREDICTED)', async () => {
    const r1 = await request(app)
      .post(`/api/matches/${matchId}/predictions`)
      .set('Authorization', `Bearer ${fExact.token}`)
      .send({ innings: 1, over: 1, bucket: '0-5' });
    assert.equal(r1.status, 201);

    const dup = await request(app)
      .post(`/api/matches/${matchId}/predictions`)
      .set('Authorization', `Bearer ${fExact.token}`)
      .send({ innings: 1, over: 1, bucket: '6-10' });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, 'ALREADY_PREDICTED');

    const rNear = await request(app)
      .post(`/api/matches/${matchId}/predictions`)
      .set('Authorization', `Bearer ${fNear.token}`)
      .send({ innings: 1, over: 1, bucket: '6-10' });
    assert.equal(rNear.status, 201);

    const rMiss = await request(app)
      .post(`/api/matches/${matchId}/predictions`)
      .set('Authorization', `Bearer ${fMiss.token}`)
      .send({ innings: 1, over: 1, bucket: '11+' });
    assert.equal(rMiss.status, 201);
  });

  it('rejects late prediction after over is locked (409 PREDICTION_LOCKED)', async () => {
    await PredictionWindow.updateOne({ matchId, cycle: 1, innings: 1, over: 1 }, { $set: { status: 'locked' } });
    const fLate = await makeFan('Late');
    const rLate = await request(app)
      .post(`/api/matches/${matchId}/predictions`)
      .set('Authorization', `Bearer ${fLate.token}`)
      .send({ innings: 1, over: 1, bucket: '0-5' });
    assert.equal(rLate.status, 409);
    assert.equal(rLate.body.error.code, 'PREDICTION_LOCKED');
  });

  it('scores exact=10, near=3, miss=0, is idempotent on re-run, and assigns unique leaderboard ranks', async () => {
    await PredictionWindow.updateOne(
      { matchId, cycle: 1, innings: 1, over: 1 },
      { $set: { status: 'complete', runs: 4, bucket: '0-5' } }
    );
    const w = await PredictionWindow.findOne({ matchId, cycle: 1, innings: 1, over: 1 }).lean();
    await evaluateWindow(w);
    await evaluateWindow({ ...w, status: 'complete' });

    const uExact = await User.findById(fExact.id).lean();
    const uNear = await User.findById(fNear.id).lean();
    const uMiss = await User.findById(fMiss.id).lean();
    assert.equal(uExact.stats.totalPoints, 10);
    assert.equal(uExact.stats.exactCorrect, 1);
    assert.equal(uNear.stats.totalPoints, 3);
    assert.equal(uNear.stats.exactCorrect, 0);
    assert.equal(uMiss.stats.totalPoints, 0);
    assert.equal(uMiss.stats.exactCorrect, 0);

    const lb = await request(app).get(`/api/matches/${matchId}/leaderboard`);
    assert.equal(lb.status, 200);
    assert.deepEqual(lb.body.leaderboard.map((r) => r.rank), [1, 2, 3]);
    assert.equal(lb.body.leaderboard[0].points, 10);
  });

  it('voids open window predictions without awarding stats (M4)', async () => {
    const r = await request(app)
      .post(`/api/matches/${matchId}/predictions`)
      .set('Authorization', `Bearer ${fNear.token}`)
      .send({ innings: 1, over: 2, bucket: '6-10' });
    assert.equal(r.status, 201);

    await voidOpenWindowsAndPredictions(matchId, 1, 1);
    const pred = await Prediction.findOne({ matchId, userId: fNear.id, over: 2 }).lean();
    assert.equal(pred.status, 'void');
    assert.equal(pred.points, 0);
    const uNear = await User.findById(fNear.id).lean();
    assert.equal(uNear.stats.totalPredictions, 1);
  });

  it('unlocks KING on 5th exact prediction only once and ignores near misses (A1)', async () => {
    await User.updateOne({ _id: fNear.id }, { $set: { 'stats.exactCorrect': 4, 'stats.totalPredictions': 10 } });
    const noneYet = await checkAndUnlockAchievements(fNear.id);
    assert.equal(noneYet.length, 0);

    await User.updateOne({ _id: fNear.id }, { $set: { 'stats.exactCorrect': 5 } });
    const first = await checkAndUnlockAchievements(fNear.id);
    const second = await checkAndUnlockAchievements(fNear.id);
    assert.equal(first.length, 1);
    assert.equal(first[0].code, 'KING');
    assert.equal(second.length, 0);
  });
});
