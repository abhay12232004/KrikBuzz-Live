# Krikbuzz Live — Build Progress

Updated by the agent after every phase. Status values: `todo`, `in_progress`, `code_ready_awaiting_keys`, `passed`, `failed`.

## Phases (`docs/IMPLEMENTATION_ROADMAP.md`)

| Phase | Name | Status | Verification / Notes |
|---|---|---|---|
| 0 | Setup | passed (offline) | `server/` and `client/` created, `npm install` complete, `server/.env` (with locally generated `JWT_SECRET`) & `client/.env` created, `GET /api/health` returns `200 { "status": "ok" }`, `vite build` passes |
| 1 | Auth | code_ready_awaiting_keys | Code written (`User`, `authController`, `requireAuth`, `requireRole`, `seed.js`). Bad signup (400) & unauth simulate (401) tested. Live DB duplicate 409 / admin 403 / seed need `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` |
| 2 | Scoring | passed | `server/src/services/scoring.js` + `server/tests/scoring.test.js`: 11/11 tests passed (overs, CRR, extras, free hit, strike rotation, innings end, 10/3/0 buckets) |
| 3 | Feed | code_ready_awaiting_keys | Code written (`Match`, `Ball`, `ballService.commitBall`, `simulator/engine.js`, `outcome.js`, `lease.js`, history API). Live 200-ball & restart test needs `MONGODB_URI` |
| 4 | Realtime | code_ready_awaiting_keys | Code written (`websocket/hub.js`, `replay.js`, `connection.js`, `tickets.js`, `scripts/wsLoadTest.js`). Live disconnect/replay test needs `MONGODB_URI` |
| 4.5 | Early deploy | todo | Owner step (Render + Vercel) after Phase 4 live test passes |
| 5 | Predictions | code_ready_awaiting_keys | Code written (`PredictionWindow`, `Prediction`, `LeaderboardEntry`, `predictionService`, `leaderboardService`). Live tx/lock/idempotency test needs `MONGODB_URI` |
| 6 | Achievements | code_ready_awaiting_keys | Code written (`config/achievements.js`, `achievementService.js`, `meController.js`). Live unlock test needs `MONGODB_URI` |
| 7 | Chat | code_ready_awaiting_keys | Code written (`ChatMessage`, `RateLimit`, `chatRateLimit.js`, `chatService.js`, `moderation.js`). Blocklist unit test passes; live 422/429/503 test needs `MONGODB_URI` & `GROQ_API_KEY` |
| 8 | AI | code_ready_awaiting_keys | Code written (`groqClient.js`, `budget.js`, `commentary.js`, `templates.js`, `ask.js`, `summary.js`, `commentaryWorker.js`, `recovery.js`). Template unit test passes; live Groq test & `/openai/v1/models` check need `GROQ_API_KEY` |
| 9 | Frontend | code_ready_awaiting_keys | Full React + Tailwind v4 client built (`Home`, `Match`, `Leaderboard`, `Login`, `Signup`, `Profile`, `Achievements`, `Admin`, `Privacy`, `Terms`, `NotFound`, `favicon.svg`, `vercel.json`). `vite build` passes & forbidden-pattern audit clean. Live E2E needs running backend + keys |
| 10 | Redis | code_ready_awaiting_keys | `services/eventBus.js` supports local EventEmitter and Redis Pub/Sub (`ioredis`). Two-instance demo needs `REDIS_URL` (optional bonus G1) |
| 11 | Deploy and harden | todo | Owner step + live URL verification |
| 12 | Walkthrough prep | todo | After Phase 11 |

## Latest Verification Output

- `npm --prefix server test`: `tests 18, pass 18, fail 0` (scoring: 11, health/error envelope: 5, offline AI helpers: 2)
- `npm --prefix client run build`: `built in 12.42s` (exit code 0)
- Forbidden-pattern audit (`ts`, `purple`, `emdash`, `madeWithAi`, `emoji`, `logSecret`): all `[]` (exit code 0)

## Environment Keys Required From Owner

Put these directly in `server/.env` (and `client/.env` for contact email). Never paste them in chat.

| File | Variable | Status |
|---|---|---|
| `server/.env` | `JWT_SECRET` | generated locally (do not overwrite unless you want to rotate) |
| `server/.env` | `MONGODB_URI` | **EMPTY — required for seed, server boot, and Phases 1/3/4/5/6/7 tests** |
| `server/.env` | `ADMIN_EMAIL` | **EMPTY — required for `npm run seed` admin account** |
| `server/.env` | `ADMIN_PASSWORD` | **EMPTY — required for `npm run seed` admin account** |
| `server/.env` | `GROQ_API_KEY` | **EMPTY — required for live AI tests (Phases 7/8)** |
| `server/.env` | `REDIS_URL` | optional (Phase 10, two-instance Pub/Sub demo) |
| `client/.env` | `VITE_CONTACT_EMAIL` | optional now, required before deploying `/privacy` and `/terms` |
