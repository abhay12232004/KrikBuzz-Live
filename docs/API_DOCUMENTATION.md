# API Documentation

Base URL: `VITE_API_URL`. JSON only. Auth header: `Authorization: Bearer <token>`.

Error shape (all endpoints):
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Email is invalid", "details": [] } }
```
Common codes: 400 `VALIDATION_ERROR`, 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 429 `RATE_LIMITED`, 500 `INTERNAL`.

## Shared shapes
```json
// user
{ "id": "65f0...", "name": "Abhay", "email": "a@x.com", "role": "fan" }

// scoreAfter
{ "cycle": 1, "innings": 1, "battingTeam": "MUM", "bowlingTeam": "DEL",
  "runs": 34, "wickets": 1, "legalBalls": 19, "overs": "3.1", "runRate": 10.74,
  "target": null, "ballsRemaining": 11,
  "striker": { "id": "m1", "name": "Arjun Rao", "runs": 21, "balls": 12, "fours": 3, "sixes": 1 },
  "nonStriker": { "id": "m3", "name": "Vivaan Iyer", "runs": 8, "balls": 6, "fours": 1, "sixes": 0 },
  "bowler": { "id": "d8", "name": "Kabir Sen", "overs": "0.1", "runs": 4, "wickets": 0 },
  "inningsComplete": false }

// ball
{ "seq": 101, "matchId": "demo", "cycle": 1, "innings": 1, "over": 4, "label": "3.1",
  "isLegal": true, "isFreeHit": false,
  "striker": { "id": "m1", "name": "Arjun Rao" }, "bowler": { "id": "d8", "name": "Kabir Sen" },
  "runs": { "bat": 4, "extras": 0, "total": 4 }, "extraType": null, "wicket": null,
  "scoreAfter": { },
  "commentary": { "status": "pending", "text": null, "source": null },
  "createdAt": "2026-12-21T10:00:00.000Z" }
```
(Numbers in examples illustrate shape only.)

## Required endpoints

### 1. `GET /api/health`
Auth: none. 200 `{ "status": "ok" }` exactly. No database call.

### 2. `POST /api/auth/signup`
Auth: none. Body `{ email, password, name }`. Rules: valid email (lowercased), password 8 to 72 bytes (bcrypt limit), name 2 to 40. Extra fields such as `role` are ignored.
DB: insert `User`. 201 `{ token, user }`. Errors: 400, 409 `EMAIL_TAKEN`, 429.

### 3. `POST /api/auth/login`
Auth: none. Body `{ email, password }`. DB: find by email with `+passwordHash`, bcrypt compare.
200 `{ token, user }`. Errors: 400, 401 `INVALID_CREDENTIALS` (same message for unknown email), 429.

### 4. `GET /api/matches`
Auth: none. 200:
```json
{ "matches": [ { "id": "demo", "title": "Mumbai Monsoons vs Delhi Comets", "status": "live",
  "teams": [{"code":"MUM","name":"Mumbai Monsoons"},{"code":"DEL","name":"Delhi Comets"}],
  "score": { "battingTeam": "MUM", "runs": 34, "wickets": 1, "overs": "3.1" }, "lastSeq": 101 } ] }
```
`status` is `live` when the simulator is running, else `paused`.

### 5. `GET /api/matches/:id/balls?since=<seq>`
Auth: none. `since`: integer >= 0, default 0. Optional `limit` 1 to 1000 (default 1000). Returns balls with `seq > since` ascending.
200 `{ "balls": [ball], "hasMore": false, "lastSeq": 101 }`. Errors: 400, 404.

### 6. WebSocket `/ws?matchId=<id>&since=<seq>`
See REALTIME_ARCHITECTURE.md.

### 7. `POST /api/matches/:id/predictions`
Auth: fan or admin. Body `{ innings, over, bucket }`: `innings` 1 or 2, `over` 1 to `oversPerInnings`, `bucket` in `0-5`, `6-10`, `11+`.
DB: transaction on `PredictionWindow` and `Prediction`.
201 `{ "prediction": { "id", "cycle", "innings", "over", "bucket", "status": "pending" } }`
Errors: 400, 401, 404, 409 `PREDICTION_LOCKED` (over started or not yet open), 409 `ALREADY_PREDICTED`.

### 8. `GET /api/matches/:id/leaderboard`
Auth: optional. Query `limit` default 50, max 100.
200 `{ "leaderboard": [ { "rank": 1, "userId", "name", "points", "exactCorrect" } ], "me": null }`
`me` holds the caller's row and rank when authenticated. Order: points desc, exactCorrect desc, earlier `lastPointsAt`. Ranks are unique.

### 9. `POST /api/matches/:id/chat`
Auth: required. Body `{ text }`: trimmed, 1 to 280. Order: auth, validate, rate limit, moderate, store, broadcast.
201 `{ "message": { "id", "userId", "name", "text", "createdAt" } }`
Errors: 400, 401, 404, 422 `MESSAGE_REJECTED` (nothing stored or sent), 429 with `Retry-After`, 503 `MODERATION_UNAVAILABLE` (nothing stored).

### 10. `POST /api/matches/:id/ask`
Auth: optional (public so it can be tested; limited to 10 per minute per IP). Body `{ question }`: 1 to 200.
200 `{ "answer": "..." }`. A question that the data cannot answer also returns 200 with `"I can't answer that from this match's data."`. Errors: 400, 404, 429. Groq failure does not error: the backend returns the computed template answer.

### 11. `POST /api/matches/:id/simulate`
Auth: **admin only**. Body optional `{ action: "start" | "stop" | "ball" | "reset" }`, default `start`.
200 `{ "status": "running", "cycle": 1, "lastSeq": 102 }`. Errors: 401, 403, 404.

## Supplementary endpoints
| Method and route | Auth | Response | Notes |
|---|---|---|---|
| `GET /api/matches/:id` | none | `{ match, scoreboard, recentBalls (30, ascending), lastSeq, predictionWindow }` | First page load. `scoreboard` = `scoreAfter` shape |
| `GET /api/matches/:id/balls/before?seq=&limit=` | none | `{ balls, hasMore }` | Older balls, limit max 60 |
| `GET /api/matches/:id/predictions/me` | user | `{ predictions }` (last 20, current match) | |
| `GET /api/matches/:id/chat` | none | `{ messages }` (latest 50, oldest first) | |
| `GET /api/matches/:id/summaries` | none | `{ summaries }` (latest 2) | G2 |
| `GET /api/matches/:id/admin-status` | admin | status, cycle, score, lastSeq, sockets, queue length, aiCallsToday, redis | |
| `GET /api/me` | user | `{ user, stats: {totalPredictions, exactCorrect, totalPoints, accuracy}, title, history }` | history = last 10 |
| `GET /api/me/achievements` | user | `{ achievements: [{code,title,threshold,unlocked,unlockedAt,progress}], next }` | |
| `POST /api/ws-ticket` | user | `{ ticket, expiresIn: 30 }` | single use |

## Postman checks
Create environment variables `base`, `fanToken`, `adminToken`. Verify: signup then login; duplicate signup 409; fan calls simulate and gets 403; admin gets 200; predict the open over twice (201 then 409); predict a started over (409); send 6 chat messages quickly (sixth is 429); send an abusive message (422) and confirm it is absent from `GET chat`.
