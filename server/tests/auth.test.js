import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { createInningsState } from '../src/services/scoring.js';
import { TEAMS } from '../src/config/teams.js';

describe('M1 auth & roles (real Atlas DB)', () => {
  const app = createApp();
  const matchId = `test_m1_${Date.now()}`;
  const fanEmail = `m1_fan_${Date.now()}@krikbuzz.test`;
  let fanToken = '';
  let fanId = '';
  let adminToken = '';

  before(async () => {
    await connectDb();
    await Match.create({
      _id: matchId,
      title: 'Test Match M1',
      teams: [
        { code: TEAMS.MUM.code, name: TEAMS.MUM.name },
        { code: TEAMS.DEL.code, name: TEAMS.DEL.name }
      ],
      oversPerInnings: 5,
      cycle: 1,
      innings: createInningsState({
        number: 1,
        battingTeam: 'MUM',
        bowlingTeam: 'DEL'
      }),
      lastSeq: 0,
      simulator: { status: 'stopped' }
    });
  });

  after(async () => {
    if (fanId) await User.deleteOne({ _id: fanId });
    await Match.deleteOne({ _id: matchId });
    await disconnectDb();
  });

  it('ignores role field in signup body and creates fan (201)', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'M1 Fan', email: fanEmail, password: 'Password123!', role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'fan');
    fanToken = res.body.token;
    fanId = res.body.user.id;
  });

  it('rejects duplicate signup with 409 EMAIL_TAKEN', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'M1 Fan Dup', email: fanEmail, password: 'Password123!' });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'EMAIL_TAKEN');
  });

  it('rejects wrong password with 401 INVALID_CREDENTIALS', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: fanEmail, password: 'WrongPassword!' });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rejects invalid JWT with 401 UNAUTHENTICATED', async () => {
    const res = await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer invalid.token.here');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHENTICATED');
  });

  it('rejects fan calling /simulate with 403 FORBIDDEN', async () => {
    const res = await request(app)
      .post(`/api/matches/${matchId}/simulate`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ action: 'start' });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });

  it('allows admin login and calling /simulate (200)', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: env.adminEmail, password: env.adminPassword });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'admin');
    adminToken = login.body.token;

    const sim = await request(app)
      .post(`/api/matches/${matchId}/simulate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'stop' });
    assert.equal(sim.status, 200);
    assert.equal(sim.body.status, 'stopped');
  });
});
