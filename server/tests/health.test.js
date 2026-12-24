import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('health and error envelope', () => {
  const app = createApp();

  it('GET /api/health returns 200 { status: "ok" } with no DB call', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });

  it('unknown route returns 404 with standard error shape', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body?.error?.code, 'NOT_FOUND');
    assert.ok(Array.isArray(res.body?.error?.details));
  });

  it('POST /api/auth/signup rejects invalid body with 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });
    assert.equal(res.status, 400);
    assert.equal(res.body?.error?.code, 'VALIDATION_ERROR');
  });

  it('POST /api/matches/demo/simulate rejects unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/matches/demo/simulate').send({ action: 'start' });
    assert.equal(res.status, 401);
    assert.equal(res.body?.error?.code, 'UNAUTHENTICATED');
  });

  it('POST /api/matches/demo/chat rejects unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/matches/demo/chat').send({ text: 'hello' });
    assert.equal(res.status, 401);
    assert.equal(res.body?.error?.code, 'UNAUTHENTICATED');
  });
});
