import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { ChatMessage } from '../src/models/ChatMessage.js';
import { RateLimit } from '../src/models/RateLimit.js';
import { createInningsState } from '../src/services/scoring.js';
import { TEAMS } from '../src/config/teams.js';

describe('M5 fan chat (real Atlas DB, mocked Groq fetch for deterministic moderation)', () => {
  const app = createApp();
  const matchId = `test_m5_${Date.now()}`;
  const origFetch = globalThis.fetch;
  let fanToken = '';
  let fanId = '';
  let timeoutMode = false;

  before(async () => {
    await connectDb();
    await Match.create({
      _id: matchId,
      title: 'Test Match M5',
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

    globalThis.fetch = async (url, init) => {
      if (String(url).includes('api.groq.com')) {
        if (timeoutMode) {
          throw new Error('MODERATION_NETWORK_TIMEOUT');
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: JSON.stringify({ abusive: false, category: 'none' }) } }]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return origFetch(url, init);
    };

    const s = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'M5 Fan', email: `m5_${Date.now()}@krikbuzz.test`, password: 'Password123!' });
    assert.equal(s.status, 201);
    fanToken = s.body.token;
    fanId = s.body.user.id;
  });

  after(async () => {
    globalThis.fetch = origFetch;
    await ChatMessage.deleteMany({ matchId });
    await RateLimit.deleteOne({ _id: `chat:${fanId}` });
    if (fanId) await User.deleteOne({ _id: fanId });
    await Match.deleteOne({ _id: matchId });
    await disconnectDb();
  });

  it('rejects empty message with 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post(`/api/matches/${matchId}/chat`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: '   ' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  it('rejects abusive message with 422 MESSAGE_REJECTED and never stores it', async () => {
    const res = await request(app)
      .post(`/api/matches/${matchId}/chat`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: 'you are an idiot' });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, 'MESSAGE_REJECTED');

    const list = await request(app).get(`/api/matches/${matchId}/chat`);
    assert.equal(list.status, 200);
    assert.equal(list.body.messages.length, 0);
  });

  it('returns 503 MODERATION_UNAVAILABLE when moderation fails and stores nothing', async () => {
    await RateLimit.deleteOne({ _id: `chat:${fanId}` });
    timeoutMode = true;
    const res = await request(app)
      .post(`/api/matches/${matchId}/chat`)
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: 'Clean message during outage' });
    timeoutMode = false;
    assert.equal(res.status, 503);
    assert.equal(res.body.error.code, 'MODERATION_UNAVAILABLE');

    const list = await request(app).get(`/api/matches/${matchId}/chat`);
    assert.equal(list.body.messages.length, 0);
  });

  it('rate limits after 5 messages in 10s with 429 and Retry-After', async () => {
    await RateLimit.deleteOne({ _id: `chat:${fanId}` });
    const statuses = [];
    for (let i = 1; i <= 6; i += 1) {
      const r = await request(app)
        .post(`/api/matches/${matchId}/chat`)
        .set('Authorization', `Bearer ${fanToken}`)
        .send({ text: `Good shot ${i}` });
      statuses.push(r.status);
      if (i === 6) assert.ok(r.headers['retry-after'], 'missing Retry-After header');
    }
    assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
  });
});
