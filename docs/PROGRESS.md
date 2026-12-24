# Krikbuzz Live — Build Progress

Updated by the agent after every phase. Status values: `todo`, `in_progress`, `code_ready_awaiting_keys`, `passed`, `failed`.

## Phases (`docs/IMPLEMENTATION_ROADMAP.md`)

| Phase | Name | Status | Verification / Notes |
|---|---|---|---|
| 0 | Setup | passed | `server/` and `client/` created, `npm install` complete, `server/.env` & `client/.env` configured, `npm run seed` seeded `demo` match & admin, `/api/health` returns `200 { "status": "ok" }`, `vite build` passes |
| 1 | Auth | passed | Live test against Atlas (no mocks): signup `201` (role stays `fan`), dup `409 EMAIL_TAKEN`, wrong pw `401`, bad JWT `401`, fan simulate `403`, admin login `200`, admin simulate `200` |
| 2 | Scoring | passed | `tests/scoring.test.js` (pure unit tests, no mocks): 11/11 passed |
| 3 | Feed | passed | Live Atlas `commitBall`: contiguous `seq` (now past `222` in simulator), history API verified |
| 4 | Realtime | passed | Live WS + **50-client `wsLoadTest.js`**: `Clients: 50, Seq range: 217..222, Total gaps: 0, Total duplicates: 0, Latency p50: 134 ms, p95: 261 ms, p99: 261 ms` |
| 4.5 | Early deploy | todo | Owner step (not requested now) |
| 5 | Predictions | passed | Live Atlas tx (no mocks): open window `201`, dup `409 ALREADY_PREDICTED`, late `409 PREDICTION_LOCKED`, idempotent `evaluateWindow` (re-run adds 0 points) |
| 6 | Achievements | passed | Live Atlas (no mocks): 5th exact unlocks `KING` once; re-run returns 0 new unlocks |
| 7 | Chat | passed | Live Atlas + Groq (no mocks): abusive `422 MESSAGE_REJECTED` (absent from `GET /chat`), safeguard 429 fallback to `openai/gpt-oss-20b`, rate limit `429` |
| 8 | AI | passed | Groq `/openai/v1/models` verified all 3 models; commentary 799 ms; `/ask` grounded 1137 ms & exact refusal; **G2 innings summaries saved live with `source: "ai"`** (cycle 4 inn 1: 388 ms, cycle 5 inn 2: 509 ms) |
| 9 | Frontend | passed | All 11 routes built with loading/empty/error states, Home SVG pitch & ball illustration, larger ScoreHeader, RecentBalls ring, `favicon.svg?v=2`, per-route `document.title`. Browser screenshot verification in progress |
| 10 | Redis | passed (pub/sub) | `REDIS_URL` is set; `Redis PING: PONG`; two subscribers (`Instance A` & `Instance B`) received published event once each (`999999`) |
| 11 | Audit (local) | passed (local) | `npm test` 18/18 passed, `wsLoadTest.js` 50 clients 0 gaps/0 dupes/p95 261 ms, security audit clean (0 tracked `.env`, 0 secrets in git history, CORS limited to `CLIENT_ORIGINS`, 0 token/password logs) |
| 12 | Walkthrough prep | passed | `docs/WALKTHROUGH.md` written in Hinglish (`explain-hinglish` skill) with 20-min script, click-by-click demo, 30 Q&A matching actual code, honest limitations |
