# Backend Architecture

## 1. Folder structure
```
server/
  package.json  .env.example
  scripts/ seed.js  wsLoadTest.js
  tests/   scoring.test.js  auth.test.js  replay.test.js  prediction.test.js  chat.test.js  ai.test.js
  src/
    server.js            boot: env, DB, bus, HTTP, WS, simulator, recovery jobs
    app.js               Express app, middleware, routes
    config/  env.js  db.js  constants.js  achievements.js  teams.js
    models/  one file per collection (DATABASE_SCHEMA.md)
    routes/  health.js  auth.js  matches.js  me.js  wsTicket.js
    controllers/ authController.js  matchController.js  predictionController.js
                 chatController.js  askController.js  adminController.js  meController.js
    middleware/  requireAuth.js  requireRole.js  optionalAuth.js  validate.js
                 loadMatch.js  chatRateLimit.js  errorHandler.js
    services/
      scoring.js          pure cricket rules, no database
      ballService.js      commits one delivery
      predictionService.js  submit and evaluate
      achievementService.js
      leaderboardService.js
      chatService.js
      statsService.js     aggregations for Ask and summaries
      eventBus.js         local or Redis publish/subscribe
      ai/ groqClient.js  commentary.js  ask.js  moderation.js  summary.js  templates.js  budget.js
    websocket/ hub.js  connection.js  replay.js  tickets.js
    simulator/ engine.js  outcome.js  lease.js
    jobs/ commentaryWorker.js  recovery.js
    utils/ AppError.js  asyncHandler.js  logger.js  serialize.js
```
Root also has `client/`, `docs/` (these files), `README.md`, `.gitignore`, and a root `package.json` with scripts `dev`, `test`, `seed`.

## 2. Layers
route → middleware → controller (parse, respond) → service (rules, DB) → model. Controllers hold no business rules. Only `scoring.js` knows cricket rules.

## 3. Constants (`config/constants.js`)
```js
export const BUCKETS = ['0-5', '6-10', '11+'];
export const POINTS = { EXACT: 10, NEAR: 3, MISS: 0 };
export const CHAT_LIMIT = { max: 5, windowMs: 10_000 };
export const CHAT_MAX_LENGTH = 280;
export const ASK_MAX_LENGTH = 200;
export const MODERATION_TIMEOUT_MS = 2500;
export const AI_TIMEOUT_MS = 6000;
export const COMMENTARY_BATCH = 6;
export const COMMENTARY_FLUSH_MS = 8000;
export const COMMENTARY_DEADLINE_MS = 30_000;
export const WS_HEARTBEAT_MS = 10_000;
export const WS_TICKET_TTL_MS = 30_000;
export const REPLAY_PAGE = 500;
```

## 4. Middleware
| Name | Behaviour |
|---|---|
| `requireAuth` | Reads `Authorization: Bearer`, verifies HS256 JWT `{sub}`, loads user, sets `req.user`; else 401 |
| `optionalAuth` | Same but continues without a user |
| `requireRole('admin')` | Checks `req.user.role` from the database; else 403 |
| `validate(schema)` | zod parse of body or query; else 400 |
| `loadMatch` | Finds `:id`; else 404 |
| `chatRateLimit` | Atomic sliding window in `RateLimit`, correct across instances |
| `errorHandler` | Maps errors to `{error:{code,message,details}}`, never leaks stacks |

Global: `helmet`, `cors` limited to `CLIENT_ORIGINS`, `express.json({limit:'10kb'})`, login and signup 10 per minute per IP, ask 10 per minute per IP. Set `app.set('trust proxy', 1)` on Render.

Chat limiter:
```js
const now = new Date(), from = new Date(now - 10_000);
const doc = await RateLimit.findOneAndUpdate(
  { _id: `chat:${userId}` },
  [
    { $set: { hits: { $filter: { input: { $ifNull: ['$hits', []] }, cond: { $gt: ['$$this', from] } } } } },
    { $set: { allowed: { $lt: [{ $size: '$hits' }, 5] } } },
    { $set: { hits: { $cond: ['$allowed', { $concatArrays: ['$hits', [now]] }, '$hits'] }, updatedAt: now } }
  ],
  { upsert: true, new: true, updatePipeline: true }
);
```
`updatePipeline: true` is needed on Mongoose 9 and harmless on 8. On a duplicate-key error from two first-time upserts, retry once.

## 5. Cricket rules (`services/scoring.js`)
`applyDelivery(state, delivery) -> { state, ball, events }` is pure and unit-tested.

| Case | Runs | Legal ball | Batter balls | Bowler runs | Strike change |
|---|---|---|---|---|---|
| Bat runs n (0,1,2,3,4,6) | n | yes | +1 | n | n is 1 or 3 |
| Wide (+k run) | 1+k | no | 0 | 1+k | k odd |
| No-ball (+n off bat) | 1+n | no | +1 | 1+n | n is 1 or 3 |
| Bye / leg bye k | k | yes | +1 | 0 | k odd |
| Wicket | 0 (run out may have runs) | unless wide/no-ball | +1 unless wide | runs | new batter takes the out batter's end |

- After the 6th legal ball the batters swap ends and the bowler changes. No bowler bowls two overs in a row; max 2 overs each when `MATCH_OVERS=5`.
- A no-ball makes the next delivery a free hit (kept through further wides or no-balls): only run out is possible.
- Wicket types: bowled, caught, lbw, stumped, run_out. Run out is not credited to the bowler.
- `oversText = Math.floor(legal/6) + '.' + (legal % 6)`. `runRate = legal ? round2(runs * 6 / legal) : 0`.
- Delivery label: `over = floor(legalBefore/6) + 1`, label `(over-1) + '.' + (legalBefore % 6 + 1)`. Extras reuse the label of the next legal ball.
- Innings ends at 10 wickets, `MATCH_OVERS * 6` legal balls, or (innings 2) runs >= target, where target = innings 1 runs + 1.

Each team in `teams.js` has 11 fictional players; positions 7 to 11 include at least 5 bowlers.

## 6. Committing a ball (`ballService.commitBall`)
One transaction (`session.withTransaction`):
1. Load `Match`; if the current innings is finished, start the next innings or cycle first.
2. Run `applyDelivery`.
3. `seq = match.lastSeq + 1`; update `Match` with filter `{_id, lastSeq: seq-1}` (abort and retry if it does not match).
4. Insert `Ball` with `commentary.status='pending'` and a `scoreAfter` snapshot.
5. Update `PredictionWindow`s (section 8).

After commit, never inside: publish `ball`, enqueue commentary, if the over completed call `evaluateWindow`, if the innings ended call `summary`. A per-match promise chain (mutex) serialises commits and publishes within a process so publish order equals `seq` order.

`transaction` callbacks can be retried by the driver, so they must have no side effects outside the database, and random outcomes are generated **before** the transaction.

## 7. Simulator
- `engine.js` uses a self-scheduling `setTimeout` (not `setInterval`): next delay = `max(0, SIM_INTERVAL_MS - elapsed)`, so ticks never overlap.
- `outcome.js` weights: dot .30, 1 .30, 2 .09, 3 .01, 4 .12, 6 .06, wicket .05, wide .04, no-ball .02, leg bye .01.
- `lease.js`: document `SimulatorLease {_id:'demo', owner: INSTANCE_ID, expiresAt}`; take with `findOneAndUpdate` when expired or owned; renew each tick; TTL 8 s. Only the leader ticks and runs the commentary worker. `SIMULATOR_ENABLED=false` never takes the lease.
- Desired state is `Match.simulator.status` (`running` default, `stopped`), so an admin request on any instance works.
- Admin actions: `start`, `stop`, `ball` (one delivery), `reset` (close the current innings, void open predictions, begin a new cycle; `seq` continues).

## 8. Prediction windows
The open window is always the next over that has not started.

| Moment (inside the ball transaction) | Change |
|---|---|
| Seed or new match | Create window cycle 1, innings 1, over 1, `open` |
| First delivery of over N | Window N `open → locked`; create the next target `open`: over N+1, or next innings over 1 if N is the last over |
| 6th legal ball of over N | Window N `locked → complete`, store `runs` and `bucket` |
| Innings ends early | Current incomplete window `→ void`; an open window for an unplayed over `→ void`; ensure next innings over 1 window exists and is `open` |

Window creation uses upsert, so it is safe to repeat. If an innings ends early, the next innings window is open for only one tick; this is accepted and documented.

The first tick after seeding waits 10 s so over 1 can be predicted. This is the only pause; no other gaps exist.

## 9. Submitting a prediction
Transaction:
1. Read `Match.cycle`. Find the window with `PredictionWindow.findOneAndUpdate({matchId, cycle, innings, over, status:'open'}, {$inc:{entries:1}})`. No document returned means 409 `PREDICTION_LOCKED` (over already started, or not yet open).
2. `Prediction.create({userId, matchId, cycle, innings, over, bucket})`. A duplicate-key error aborts the transaction (the `entries` increment is rolled back) and returns 409 `ALREADY_PREDICTED`.

Step 1 writes the same document the ball transaction locks, so MongoDB makes one of them retry. A prediction can never slip in after the over starts.

## 10. Evaluation (idempotent)
`evaluateWindow(window)` for every `pending` prediction of the window, one transaction per fan:
1. `Prediction.updateOne({_id, status:'pending'}, {status:'scored', points, exact, scoredAt})`. If nothing changed, stop.
2. `$inc` `User.stats` (totalPredictions 1, exactCorrect 0/1, totalPoints).
3. Upsert `LeaderboardEntry` with `$inc`.
4. `achievementService.check(userId)`: for each threshold reached, `User.updateOne({_id, 'achievements.code': {$ne: code}}, {$push: {achievements: {code, unlockedAt}}})`.

Then set the window `evaluated`, publish `leaderboard`, and send `prediction_result` and `achievement_unlocked` to that user only. Void windows set predictions to `void` without statistics. `jobs/recovery.js` runs at boot and every 30 s: evaluates `complete` windows left behind by a crash.

## 11. Controllers and services summary
| Controller | Calls |
|---|---|
| auth | bcrypt, JWT, `User` |
| match | `Match`, `Ball`, `InningsSummary` |
| prediction | predictionService, leaderboardService |
| chat | moderation, chatService, eventBus |
| ask | statsService, ai/ask |
| admin | engine |
| me | `User`, `Prediction`, achievements config |

## 12. WebSocket and AI
See REALTIME_ARCHITECTURE.md and AI_ARCHITECTURE.md.

## 13. Operations
Log one line per ball commit (`seq`, ms) and per AI call (task, model, ms, result). On `SIGTERM`: stop the simulator, release the lease, close sockets with code 1012, close DB. On boot, create indexes before starting the simulator.
