import http from 'node:http';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { initEventBus, closeEventBus } from '../src/services/eventBus.js';
import { initWebSocketHub, closeWebSocketHub } from '../src/websocket/hub.js';
import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { PredictionWindow } from '../src/models/PredictionWindow.js';
import { InningsSummary } from '../src/models/InningsSummary.js';
import { createInningsState } from '../src/services/scoring.js';
import { commitBall } from '../src/services/ballService.js';
import { TEAMS } from '../src/config/teams.js';

describe('M2 feed & M3 websocket replay (real Atlas DB + real WS)', () => {
  const matchId = `test_m3_${Date.now()}`;
  let server;
  let port;

  before(async () => {
    await connectDb();
    await initEventBus();
    await Match.create({
      _id: matchId,
      title: 'Test Match M2/M3',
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
    await PredictionWindow.create({ matchId, cycle: 1, innings: 1, over: 1, status: 'open', entries: 0 });

    const app = createApp();
    server = http.createServer(app);
    initWebSocketHub(server);
    await new Promise((r) => server.listen(0, r));
    port = server.address().port;
  });

  after(async () => {
    await closeWebSocketHub();
    await closeEventBus();
    if (server) await new Promise((r) => server.close(r));
    await Ball.deleteMany({ matchId });
    await PredictionWindow.deleteMany({ matchId });
    await InningsSummary.deleteMany({ matchId });
    await Match.deleteOne({ _id: matchId });
    await disconnectDb();
  });

  it('commits balls with unique increasing seq and scoreAfter matching stored totals (M2)', async () => {
    const b1 = await commitBall(matchId, { batRuns: 4, extraType: null, extraRuns: 0, wicket: null });
    const b2 = await commitBall(matchId, { batRuns: 0, extraType: 'wide', extraRuns: 0, wicket: null });
    const b3 = await commitBall(matchId, { batRuns: 2, extraType: null, extraRuns: 0, wicket: null });
    assert.deepEqual([b1.seq, b2.seq, b3.seq], [1, 2, 3]);
    assert.equal(b3.scoreAfter.runs, 7);
    assert.equal(b3.scoreAfter.legalBalls, 2);
    assert.equal(b3.scoreAfter.overs, '0.2');

    // Restart continuation: next commit continues from Match.lastSeq (3 -> 4)
    const b4 = await commitBall(matchId, { batRuns: 1, extraType: null, extraRuns: 0, wicket: null });
    assert.equal(b4.seq, 4);
    assert.equal(b4.scoreAfter.runs, 8);
  });

  it('replays missed balls in ascending order with zero gaps or duplicates on reconnect (M3)', async () => {
    await commitBall(matchId, { batRuns: 0, extraType: null, extraRuns: 0, wicket: null });
    const ws = new WebSocket(`ws://localhost:${port}/ws?matchId=${matchId}&since=2`);
    const receivedSeqs = [];
    let replayEnded = false;

    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('replay timeout')), 10000);
      ws.on('message', (d) => {
        const msg = JSON.parse(String(d));
        if (msg.type === 'ball') receivedSeqs.push(msg.seq);
        if (msg.type === 'replay_end') {
          replayEnded = true;
          clearTimeout(t);
          resolve();
        }
      });
      ws.on('error', reject);
    });
    ws.close();

    assert.equal(replayEnded, true);
    assert.deepEqual(receivedSeqs, [3, 4, 5]);
  });

  it('race test: ball published while replay is running is neither lost nor duplicated (M3)', async () => {
    const ws = new WebSocket(`ws://localhost:${port}/ws?matchId=${matchId}&since=0`);
    const seen = [];
    let sawReplayEnd = false;
    let commitDone = false;

    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`race timeout, seen=${seen.join(',')}`)), 10000);
      const maybeFinish = () => {
        if (sawReplayEnd && commitDone && seen.length >= 6) {
          // Wait briefly to catch any accidental duplicate delivery
          setTimeout(() => {
            clearTimeout(t);
            resolve();
          }, 400);
        }
      };
      ws.on('open', () => {
        commitBall(matchId, { batRuns: 6, extraType: null, extraRuns: 0, wicket: null })
          .then(() => {
            commitDone = true;
            maybeFinish();
          })
          .catch(reject);
      });
      ws.on('message', (d) => {
        const msg = JSON.parse(String(d));
        if (msg.type === 'ball') {
          seen.push(msg.seq);
          maybeFinish();
        }
        if (msg.type === 'replay_end') {
          sawReplayEnd = true;
          maybeFinish();
        }
      });
      ws.on('error', reject);
    });
    ws.close();

    assert.equal(sawReplayEnd, true);
    assert.deepEqual(seen, [1, 2, 3, 4, 5, 6]);
  });
});
