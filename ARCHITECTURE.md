# Krikbuzz Live — Architecture

This document describes the system **as built** across `server/` and `client/`. Detailed specs live in `docs/`.

## 1. System Overview

```text
Browser (React + Vite on Vercel)
  |-- HTTPS /api/* --> Express 5 REST API (Render)
  |-- WSS   /ws    --> ws WebSocket Hub (same HTTP server, noServer: true)
                             |              |              |
                       MongoDB Atlas    Groq API     Redis Cloud (optional)
                       (source of      (async AI     (Pub/Sub between
                        truth, txs)     features)     server instances)
```

- **Language:** JavaScript only (`.js` / `.jsx`, `"type": "module"`).
- **Backend layers:** `route -> middleware -> controller -> service -> model`. Controllers handle request parsing and HTTP responses only; business rules live in services, and cricket rules live exclusively in `server/src/services/scoring.js`.
- **Server authority:** Roles, scores, run rates, overs, prediction locks, points, rankings, and badges are computed on the server only. The client renders `scoreAfter` directly from the latest applied ball.

## 2. Data Model (MongoDB Atlas / Mongoose)

All 13 collections live in `server/src/models/`:

| Collection | Key fields | Indexes / Constraints |
|---|---|---|
| `User` | `name`, `email`, `passwordHash` (`select: false`), `role` (`fan`/`admin`), `stats`, `achievements` (max 5) | `{ email: 1 }` unique |
| `Match` | `_id` (string, e.g. `"demo"`), `teams`, `oversPerInnings`, `cycle`, `innings` (snapshot), `lastSeq`, `simulator.status` | `_id` primary |
| `Ball` | `matchId`, `seq`, `cycle`, `innings`, `over`, `label`, `isLegal`, `runs`, `extraType`, `wicket`, `scoreAfter`, `commentary` | `{ matchId: 1, seq: 1 }` unique; `{ matchId: 1, cycle: 1, innings: 1, over: 1 }`; `{ 'commentary.status': 1, createdAt: 1 }`; TTL on `createdAt` (`BALL_RETENTION_DAYS`) |
| `PredictionWindow` | `matchId`, `cycle`, `innings`, `over`, `status` (`open`/`locked`/`complete`/`evaluated`/`void`), `entries`, `runs`, `bucket` | `{ matchId: 1, cycle: 1, innings: 1, over: 1 }` unique; `{ status: 1 }` |
| `Prediction` | `userId`, `matchId`, `cycle`, `innings`, `over`, `bucket`, `status`, `points`, `exact`, `scoredAt` | `{ userId: 1, matchId: 1, cycle: 1, innings: 1, over: 1 }` unique; `{ matchId: 1, cycle: 1, innings: 1, over: 1, status: 1 }`; `{ userId: 1, createdAt: -1 }` |
| `LeaderboardEntry` | `matchId`, `userId`, `name`, `points`, `exactCorrect`, `lastPointsAt` | `{ matchId: 1, userId: 1 }` unique; `{ matchId: 1, points: -1, exactCorrect: -1, lastPointsAt: 1 }` |
| `ChatMessage` | `matchId`, `userId`, `name`, `text` (max 280) | `{ matchId: 1, createdAt: -1 }` |
| `InningsSummary` | `matchId`, `cycle`, `innings`, `highlights` (length 3), `source` (`ai`/`template`) | `{ matchId: 1, cycle: 1, innings: 1 }` unique |
| `CommentaryCache` | `_id` (SHA-256 of ball facts), `text` | `_id` primary |
| `RateLimit` | `_id` (`chat:<userId>`), `hits` (`[Date]`), `allowed`, `updatedAt` | TTL 60 s on `updatedAt` |
| `WsTicket` | `_id` (SHA-256 of ticket), `userId`, `expiresAt` | TTL 0 on `expiresAt` |
| `SimulatorLease` | `_id` (`"demo"`), `owner`, `expiresAt` | `_id` primary |
| `AiUsage` | `_id` (`YYYY-MM-DD:task`), `calls` | `_id` primary |

## 3. Sequenced Ball Commit & Simulator

Files: `server/src/services/scoring.js`, `server/src/services/ballService.js`, `server/src/simulator/engine.js`, `server/src/simulator/lease.js`, `server/src/simulator/outcome.js`.

1. **Single leader:** `engine.js` uses a self-scheduling `setTimeout` loop (no overlapping ticks). Before bowling, it acquires or renews a MongoDB `SimulatorLease` (`_id: "demo"`, 8 s TTL). Only the lease holder runs the simulator and commentary worker.
2. **Pure scoring:** Random delivery outcomes are generated *before* opening a MongoDB transaction so driver retries stay side-effect-free. `applyDelivery(state, delivery)` computes the next innings state, `scoreAfter` snapshot, and boundary flags (`isFirstBallOfOver`, `overCompleted`, `inningsEnded`).
3. **Atomic commit:** Inside `withMatchLock(matchId)` (per-process promise mutex) and `session.withTransaction`:
   - Reads `Match` and rolls to the next innings/cycle if the previous innings ended.
   - Assigns `seq = match.lastSeq + 1` and updates `Match` with the optimistic filter `{ _id: matchId, lastSeq: seq - 1 }`.
   - Inserts `Ball` with `commentary.status = "pending"` and a unique compound index `{ matchId: 1, seq: 1 }`.
   - Transitions `PredictionWindow` (`open -> locked` on the first ball of an over, using an upsert without filtering on `status: "open"` so repeated first-ball wides/no-balls never trigger duplicate key errors; `locked -> complete` on the 6th legal ball; opens the next target window).
4. **Strict post-commit side effects:** Only *after* the transaction commits does the server publish `{ type: "ball", seq, ball }` to `eventBus`, enqueue commentary asynchronously, evaluate completed windows, or generate innings summaries. **No AI call runs before or inside the ball commit or broadcast.**

`seq` never resets across server restarts, deploys, or new match cycles.

## 4. Real-time WebSocket Hub & Gap-Free Replay

Files: `server/src/websocket/hub.js`, `server/src/websocket/replay.js`, `server/src/websocket/connection.js`, `server/src/websocket/tickets.js`, `client/src/hooks/useMatchSocket.js`.

### Authentication without JWT in the URL
1. An authenticated client calls `POST /api/ws-ticket` with its Bearer JWT.
2. The server generates a 32-byte random ticket, stores its SHA-256 hash in `WsTicket` (30 s TTL), and returns the raw ticket.
3. After the WebSocket opens, the client sends `{ "type": "auth", "ticket": "..." }`.
4. The server consumes the ticket atomically via `findOneAndDelete`, checks expiry, and binds `userId` to the socket for personal events (`prediction_result`, `achievement_unlocked`).

### Subscribe-first replay-to-live handoff
Querying the database before subscribing would lose deliveries committed in between. Instead:
1. Validate `matchId` (close `4004` if unknown), `since` (close `4000` if invalid), and `Origin`.
2. Add the socket to the match room **synchronously before any `await`**, with `mode = "replaying"` and an empty `buffer`.
3. Stream balls with `seq > lastSent` from MongoDB in ascending pages of `500`, updating `lastSent` as each sends and draining if `bufferedAmount > 1 MB`.
4. Live events arriving during the query are appended to `client.buffer` (closing slow consumers with `1013` if the buffer exceeds `2000`).
5. Without yielding (`await`), sort the buffer, switch `mode = "live"`, flush through `deliverEvent` (dropping duplicates where `seq <= lastSent`, triggering `catchUp` on any gap where `seq > lastSent + 1`), and emit `{ type: "replay_end", lastSeq, count }`.
6. Every `10 s`, the hub broadcasts `heartbeat` with `Match.lastSeq` and repairs any live socket that fell behind.

On the client, `useMatchSocket.js` ignores `seq <= lastContiguous`, applies `seq === lastContiguous + 1`, reconnects from `lastContiguous` on any gap, applies exponential backoff with jitter (`0.5s` to `10s`), listens to `online`/`offline`/`visibilitychange`, and refetches chat/leaderboard/window/summaries after `replay_end`.

## 5. Predictions, Scoring & Achievements

Files: `server/src/services/predictionService.js`, `server/src/services/leaderboardService.js`, `server/src/services/achievementService.js`.

- **Submission lock safety:** `submitPrediction` runs in a transaction that increments `entries` on `PredictionWindow` with `{ matchId, cycle, innings, over, status: "open" }` and inserts `Prediction`. Because `commitBall` writes the exact same window document, MongoDB write conflicts guarantee a prediction cannot slip in after an over starts (`409 PREDICTION_LOCKED`).
- **One prediction per over per cycle:** Unique index `{ userId, matchId, cycle, innings, over }` rejects duplicates with `409 ALREADY_PREDICTED`. Including `cycle` allows looping 5-over demos to accept fresh predictions every cycle.
- **Idempotent evaluation:** For each pending prediction in a completed window, `evaluateWindow` runs a per-fan transaction starting with `Prediction.updateOne({ _id, status: "pending" }, { $set: { status: "scored", ... } })`. If `modifiedCount === 0`, stats and leaderboard `$inc` operations are skipped. Incomplete overs set predictions to `void` with `0` points.
- **Leaderboard ranking:** Sorted by `points desc, exactCorrect desc, lastPointsAt asc, _id asc` with unique sequential ranks assigned server-side.
- **Lifetime badges:** `achievementService.js` unlocks badges (`KING`, `MASTER`, `CHAMPION`, `LEGEND`, `ORACLE`) using `{ _id: userId, "achievements.code": { $ne: code } }` so duplicate unlocks cannot occur. Near misses never increment `exactCorrect`.
- **Crash recovery:** `server/src/jobs/recovery.js` runs at boot and every `30 s` to evaluate any `complete` windows left behind and sweep stale `pending` commentary older than `30 s`.

## 6. Fan Chat Moderation & Rate Limiting

Files: `server/src/controllers/chatController.js`, `server/src/middleware/chatRateLimit.js`, `server/src/services/ai/moderation.js`, `server/src/services/chatService.js`.

Strict execution order:
1. `requireAuth` (JWT verified, user loaded from DB)
2. `validate` (trimmed text, 1 to 280 chars; empty -> `400`)
3. `chatRateLimit` (atomic MongoDB aggregation-pipeline sliding window in `RateLimit`, max `5` per `10 s` across instances; overflow -> `429` with `Retry-After`)
4. `moderateMessage`:
   - Normalized local English/Hinglish blocklist (hit -> `422 MESSAGE_REJECTED`, zero API call)
   - Primary Groq moderation model (`2500 ms` timeout, user text wrapped in `<<<...>>>` delimiters)
   - Fallback Groq model (`2000 ms` timeout) on error/timeout/429
   - **Fail closed:** if both fail (or no key in production), return `503 MODERATION_UNAVAILABLE` and store nothing
5. `ChatMessage.create` and publish `{ type: "chat", message }`

## 7. AI Guardrails & Fallbacks

Files: `server/src/services/ai/groqClient.js`, `commentary.js`, `templates.js`, `ask.js`, `summary.js`, `budget.js`.

All Groq calls go through `groqClient.js` with `AbortController` timeouts, `maxRetries: 0`, `reasoning_effort: "low"` for `gpt-oss` models, usage logging, and daily counting in `AiUsage`.

- **Ball commentary:** Leader-only in-memory queue backed by `Ball.commentary.status`. Batches up to `6` balls or flushes every `8 s`, caches by SHA-256 of ball facts (`CommentaryCache`), respects `AI_COMMENTARY_DAILY_CALL_CAP`, and validates every line (length, digits match facts, no stray player names, no emoji, outcome keywords agree). Failures fall back to deterministic `templates.js` lines tagged `Auto`.
- **Ask the Match:** Keyword intent matching (with prompt-injection patterns rejected as `unsupported`) plus optional Groq classification into a fixed intent list. `statsService.js` computes exact answers from MongoDB; optional rewording receives only verified facts JSON and is accepted only if every digit matches. Refusal: `"I can't answer that from this match's data."`.
- **Innings summary (G2):** Computes top scorer, best bowler (or most economical if wicketless), and turning-point over (`runs + 10 * wickets`), validates 3 rewritten lines against facts (else uses templates), and upserts once on `{ matchId, cycle, innings }`.

## 7.1 Multi-Instance Pub/Sub & Scaling to 100k Fans

Files: `server/src/services/eventBus.js`, `server/src/websocket/hub.js`.

- Without `REDIS_URL`, `eventBus.js` uses an in-process `EventEmitter`.
- With `REDIS_URL`, it opens separate `ioredis` publish and subscribe connections, `psubscribe`s to `kb:match:*`, and does **not** deliver locally on publish (every instance receives events once via Redis subscription).
- On Redis reconnect, the hub triggers `catchUp` for active sockets to recover any messages dropped while disconnected (since Redis Pub/Sub does not persist messages).

### First bottlenecks at 100,000 concurrent fans (discussion, not a claim)
1. **Single-process WebSocket fan-out (CPU/memory):** Mitigate with multiple backend instances behind a load balancer and measured socket-per-instance limits.
2. **Reconnect storms:** Simultaneous replays querying MongoDB; mitigate with in-memory/Redis ring buffers of recent balls and jittered backoff.
3. **Hot `PredictionWindow.entries` document:** Transactional `$inc` creates write contention; decouple counter updates or queue predictions per over.
4. **Evaluation loop:** One transaction per fan; batch updates in background workers.
5. **Non-persistent Pub/Sub:** Move to Redis Streams for durable cross-instance delivery.

## 8. Key Trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| MongoDB transactions for `seq` & prediction locks | Strong consistency; prevents duplicate `seq` and late predictions across instances | Higher per-ball write latency (~200 to 600 ms on Atlas) than in-memory counters |
| Subscribe-first WS replay (`room.add` before DB query) | Eliminates replay-to-live ball loss without distributed locks | Requires per-socket buffer (`max 2000`) and dedupe logic |
| Single-use WS ticket in first message | Keeps long-lived JWTs out of URLs and proxy logs | Adds one extra `POST /api/ws-ticket` call per authenticated reconnect |
| Redis Pub/Sub instead of Redis Streams | Simple, fast cross-instance fan-out; runs locally without Redis | Fire-and-forget; dropped messages rely on MongoDB heartbeat/gap replay |
| Batched, cached AI commentary + template fallback | Cuts Groq calls and guarantees balls never wait for AI | Under quota limits, lines fall back to simpler `Auto` templates |
| Fail-closed chat moderation (`503`) | Abusive content is never stored or broadcast during AI outages | Chat posting pauses when both Groq moderation models are unavailable |
| Looping 5-over match with `cycle` | Evaluators can see full innings, summaries, and predictions in ~3 minutes | Adds `cycle` to prediction and window indexes; short window after early innings end |
| JWT in `localStorage` | Simple cross-origin Vercel-to-Render auth with no cookie CORS complexity | Exposed if an XSS bug occurs (next step: `HttpOnly` cookies) |

## 9. Security Controls & Honest Limitations

- **Controls:** `helmet()`, `cors` restricted to `CLIENT_ORIGINS`, `app.set('trust proxy', 1)`, `express.json({ limit: '10kb' })`, IP rate limits on auth and `/ask`, WebSocket `Origin` validation, `bcrypt` cost 12, HS256 JWT, single-use WS tickets, no secrets in git, and `.env` ignored.
- **Data retention:** `Ball` documents carry a TTL index (`BALL_RETENTION_DAYS=10`) to stay within Atlas free-tier storage.
- **Honest limitations:**
  - Groq free-tier rate limits (`3 RPM` safeguard, `100 RPD` on `gpt-oss-20b` observed during testing) trigger automatic fallback/template paths under heavy traffic.
  - Redis Pub/Sub is fire-and-forget; MongoDB remains the source of truth for replay.
  - The client stores JWTs in `localStorage`, which would be exposed if an XSS vulnerability existed.
  - If an innings ends early (all out or target chased), the next innings' over 1 prediction window stays open for only one simulator tick.
  - Load evidence is strictly limited to measured local tests (`50` concurrent WebSocket clients).
  - Render's free web tier sleeps after 15 minutes of inactivity, pausing the simulator.
