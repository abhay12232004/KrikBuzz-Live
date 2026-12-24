# Realtime Architecture

## 1. Plain-language picture
Think of numbered pages in a notebook. The server writes each ball on the next page. A fan who returns says "I read up to page 20". The server hands over 21 onwards, while keeping any page written during the handover in a tray, then empties the tray and skips pages already given.

## 2. Connection
`wss://api.<your-domain>/ws?matchId=demo&since=20`
- One HTTP server; `ws` with `noServer: true`, handle `upgrade` for path `/ws`.
- Unknown `matchId`: close 4004. Bad `since`: close 4000. A present `Origin` that is not allowed is rejected; a missing `Origin` (test tools) is accepted.
- The live feed is public and read-only. `maxPayload` 4 KB.
- `since` omitted means "from now". `since=0` means everything still stored. The web app first calls `GET /api/matches/:id`, then connects with `since=lastSeq`.

## 3. Authentication without a token in the URL
The connection contract has only `matchId` and `since`, so nothing is added to it.
1. Logged-in client calls `POST /api/ws-ticket` with its JWT header.
2. Server returns a random 32-byte ticket, stores its hash for 30 s.
3. After the socket opens the client sends `{"type":"auth","ticket":"..."}`.
4. Server consumes it with `findOneAndDelete` (single use, checks expiry) and binds `userId` to the socket.

Only personal events need this. A long-lived JWT never appears in a URL or log. Get a new ticket on every reconnect.

## 4. Messages
Server to client:
| type | Payload | Sequenced | Audience |
|---|---|---|---|
| `hello` | `{matchId, lastSeq}` | | socket |
| `ball` | `{seq, ball}` | yes | room |
| `replay_end` | `{lastSeq, count}` | | socket |
| `commentary` | `{seq, text, source}` | refers to a ball | room |
| `window` | `{cycle, innings, over, status}` | | room |
| `leaderboard` | `{top}` (top 10) | | room |
| `chat` | `{message}` | | room |
| `innings_summary` | `{cycle, innings, highlights, source}` | | room |
| `heartbeat` | `{lastSeq}` | | room, every 10 s |
| `auth_ok` | `{}` | | socket |
| `prediction_result` | `{cycle, innings, over, runs, bucket, points, exact, void}` | | user |
| `achievement_unlocked` | `{code, title, unlockedAt}` | | user |

Client to server: `auth`, and `{"type":"ping"}` every 25 s (keeps a free Render instance awake while viewers exist). Anything else is ignored.

Only balls carry the replayable `seq`. Other events are recovered by refetching REST after reconnect.

## 5. Sequence numbers
`seq` is per match, starts at 1, increases by exactly 1, never resets (not on new cycle, restart or deploy). It is assigned inside the ball transaction, so a rolled back commit leaves no gap. After restart the server continues from `Match.lastSeq`.

## 6. Replay-to-live handoff
The naive version loses balls: query the database first, subscribe second, and a ball saved in between is in neither. We subscribe first.

```js
function onConnect(ws, room, since) {
  const c = { ws, lastSent: since, mode: 'replaying', buffer: [] };
  room.add(c);                 // synchronous, BEFORE any await
  catchUp(c);
}

async function catchUp(c) {
  c.mode = 'replaying';
  let page;
  do {
    page = await Ball.find({ matchId: c.matchId, seq: { $gt: c.lastSent } })
      .sort({ seq: 1 }).limit(500).lean();
    for (const b of page) { send(c, ballEvent(b)); c.lastSent = b.seq; }
    await drain(c.ws);          // wait while bufferedAmount > 1 MB
  } while (page.length === 500);

  // no await from here to the end
  const queued = c.buffer.splice(0).sort((a, b) => (a.seq ?? Infinity) - (b.seq ?? Infinity));
  c.mode = 'live';
  for (const e of queued) deliver(c, e);
  send(c, { type: 'replay_end', lastSeq: c.lastSent });
}

function deliver(c, e) {
  if (c.mode === 'replaying') { c.buffer.push(e); if (c.buffer.length > 2000) c.ws.close(1013); return; }
  if (e.type !== 'ball') return send(c, e);
  if (e.seq <= c.lastSent) return;                                      // duplicate
  if (e.seq > c.lastSent + 1) { c.buffer.push(e); catchUp(c); return; } // gap: repair from DB
  send(c, e); c.lastSent = e.seq;
}
```
`replay.js` also counts replayed balls for `replay_end.count` and catches errors by closing with 1011 so the client retries. When `since` is omitted, set `lastSent` from `Match.lastSeq` after `room.add`.

### Worked example
Fan has 20. Server has 25.
| Step | Event | `lastSent` | Buffer |
|---|---|---|---|
| 1 | Socket joins room | 20 | empty |
| 2 | Database query starts | 20 | empty |
| 3 | Ball 26 is published | 20 | 26 |
| 4 | Query returns 21 to 26; send them | 26 | 26 |
| 5 | Flush: 26 <= 26, dropped | 26 | empty |
| 6 | Ball 27 arrives live | 27 | empty |

If the query returned only 21 to 25, step 5 would send 26. Either way: 21 to 27, once each, in order.

### Heartbeat repair
If the last message from another instance is lost, no later ball reveals the gap at once. Every 10 s the hub reads `Match.lastSeq` once per room and runs `catchUp` for any live socket behind it.

## 7. Client algorithm (`useMatchSocket.js`)
```js
// state: ballsBySeq (Map), lastContiguous
onMessage(ball):
  if (ball.seq <= lastContiguous) ignore
  else if (ball.seq === lastContiguous + 1) apply; lastContiguous++
  else reconnect with since = lastContiguous      // never skip a gap
```
- The scoreboard is replaced by `scoreAfter` of the highest applied ball.
- Reconnect delay: 0.5, 1, 2, 4, 8, 10 s (max), plus up to 30% random jitter. Reset after `replay_end`.
- No message for 25 s: treat as dead, close and reconnect. Listen to `online`, `offline`, `visibilitychange`.
- After `replay_end`: refetch chat, leaderboard, window, summaries; if any held ball still has pending commentary, call `GET balls?since=<that seq - 1>` and merge.
- A `commentary` event for an unknown `seq` is held until the ball arrives.

## 8. Broadcasting and latency
Serialise each event once, send the same string to every socket in the room. Skip and close sockets whose `bufferedAmount` exceeds 1 MB; they reconnect and replay. Protocol ping every 30 s; terminate sockets that miss a pong. Latency is measured as client receive time minus `ball.createdAt` in `wsLoadTest.js` (same machine clock or NTP).

## 9. Redis Pub/Sub (G1)
`eventBus.js` has one interface: `publish(matchId, event, {userId})` and `subscribe(handler)`.
- Without `REDIS_URL`: in-process `EventEmitter`.
- With Redis: two `ioredis` connections (a subscribing connection cannot publish). Channel `kb:match:<id>`. Each instance `psubscribe`s `kb:match:*` at boot.
- The publisher does **not** also deliver locally. All delivery comes through the subscription, so each event is delivered once.
- Personal events carry `userId`; each instance sends them only to that user's sockets.
- Pub/Sub does not store messages. The database is the truth; gap detection, heartbeat and `catchUp` of all sockets on Redis reconnect repair losses.
- If publishing fails, deliver locally and log it.

```
Instance A (simulator leader) ── publish ──> Redis ──> A ──> fans on A
                                                  └──> B ──> fans on B
```
Demo: run `PORT=4000 INSTANCE_ID=a` and `PORT=4001 INSTANCE_ID=b` with the same database and Redis, connect one test client to each, show identical `seq` streams, then stop A and show B taking over the simulator lease within about 8 s.

## 10. Scaling to 100,000 fans (discussion, not a claim)
| Area | First problem | Next step |
|---|---|---|
| Sockets and fan-out | Likely the first limit: CPU and memory of one Node process writing to every socket | Many instances behind a load balancer, measure sockets per instance |
| Reconnect storms | 100k replays query MongoDB together | Keep last N balls in memory or Redis, jittered backoff |
| Predictions | `PredictionWindow.entries` is one hot document, transactions would conflict | Replace counter with a lock that reads a version, or queue per over |
| Evaluation | One transaction per fan | Batch and background workers |
| Heartbeat reads | Small | Already one per room |
| AI | Commentary cost does not grow with fans (one per ball). Ask and moderation do | Cache answers per `seq`, queue, limits |
| Pub/Sub | Fire and forget | Redis Streams |

Our measured claim is only what the load test shows (target: 50 clients, then 500 locally).
