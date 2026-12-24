# Krikbuzz Live — Build Progress

Updated by the agent after every phase. Status values: `todo`, `in_progress`, `code_ready_awaiting_keys`, `passed`, `failed`.

## Phases (`docs/IMPLEMENTATION_ROADMAP.md`)

| Phase | Name | Status | Verification / Notes |
|---|---|---|---|
| 0 | Setup | passed | `server/` and `client/` created, `npm install` complete, `server/.env` & `client/.env` configured, `npm run seed` seeded `demo` match & admin, `/api/health` returns `200 { "status": "ok" }`, `vite build` passes |
| 1 | Auth | passed | Live test against Atlas (no mocks): signup `201` (role stays `fan`), dup `409 EMAIL_TAKEN`, wrong pw `401`, bad JWT `401`, fan simulate `403`, admin login `200`, admin simulate `200` |
| 2 | Scoring | passed | `tests/scoring.test.js` (pure unit tests, no mocks): 11/11 passed (31 legal balls = 5.1, CRR, extras, free hit, strike rotation, innings end, 10/3/0 buckets) |
| 3 | Feed | passed | Live Atlas `commitBall` test (no mocks): `seq: 1` (`0.1`) & `seq: 2` (`0.2`) committed atomically and returned contiguously via `GET /api/matches/demo/balls?since=...` |
| 4 | Realtime | passed | Live WS test (no mocks): `hello`, `replay_end`, single-use `ws-ticket` -> `auth_ok` on `/ws?matchId=demo&since=0` |
| 4.5 | Early deploy | todo | Owner step: deploy `server/` to Render and `client/` to Vercel |
| 5 | Predictions | passed | Live Atlas tx test (no mocks): open window `201`, dup `409 ALREADY_PREDICTED`, late `409 PREDICTION_LOCKED`, idempotent `evaluateWindow` (re-run adds 0 points) |
| 6 | Achievements | passed | Live Atlas test (no mocks): 5th exact unlocks `KING` once; re-run returns 0 new unlocks |
| 7 | Chat | passed | Live Atlas + Groq test (no mocks): abusive `422 MESSAGE_REJECTED` (absent from `GET /chat`), safeguard 429 fell back to `openai/gpt-oss-20b`, rate limit returned `429` (`201,201,201,201,429,429`) |
| 8 | AI | passed | Live Groq `/openai/v1/models` verified all 3 models (`openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `openai/gpt-oss-safeguard-20b`); commentary 799ms, `/ask` grounded 1137ms, `/ask` refusal exact |
| 9 | Frontend | passed (build) | All 11 pages built (`Home`, `Match`, `Leaderboard`, `Login`, `Signup`, `Profile`, `Achievements`, `Admin`, `Privacy`, `Terms`, `NotFound`), `client/public/favicon.svg` + `?v=2` cache-bust, per-route `document.title` via `RouteTitle`, `vite build` passes in 10.27s, forbidden-pattern audit clean. Visual check at 320px/1280px still pending owner browser verification |
| 10 | Redis | passed (pub/sub) | `Redis PING: PONG`; two subscribers (`Instance A` & `Instance B`) on `kb:match:*` each received published test event once (`seq: 999999`). Full two-process kill/lease takeover demo pending |
| 11 | Deploy and harden | partial (local audit done) | Local checklist audited against `docs/ANTIGRAVITY_MASTER_INSTRUCTIONS.md` section 5; secrets audit clean (0 tracked `.env`, 0 grep hits). Live deployed URL, custom domain, and 50-client `wsLoadTest.js` pending owner deployment |
| 12 | Walkthrough prep | todo | After live deployment |

## Phase 11 Audit Summary (`docs/ANTIGRAVITY_MASTER_INSTRUCTIONS.md` section 5)

| Req | Status | Evidence |
|---|---|---|
| M1 Auth & roles | pass | Live Atlas test (`liveVerify.mjs`, no mocks): 201 fan, 409 dup, 401 bad pw/JWT, 403 fan simulate, 200 admin simulate |
| M2 Feed & data model | pass | `scoring.test.js` (11/11 pure unit tests) + live Atlas `seq: 1, 2` contiguous |
| M3 Realtime WS | pass (single client) / untested (50-client load) | Live WS `hello`, `replay_end`, `auth_ok`; 50-client `wsLoadTest.js` pending |
| M4 Predictions & leaderboard | pass | Live Atlas tx: 201, 409 dup, 409 locked, idempotent evaluation (re-run adds 0) |
| M5 Fan chat | pass | Live Atlas + Groq: 422 absent from GET, fallback on 429, rate limit 429 |
| M6 AI features | pass | Live Groq models verified, commentary 799ms, `/ask` grounded & refusal |
| M7 UI quality | pass (build & code) / untested (manual a11y) | `vite build` 10.27s, forbidden-pattern audit 0 hits, ARIA/focus/tabs/reduced-motion implemented |
| G1 Redis Pub/Sub | pass (pub/sub) / untested (kill leader) | `Redis PING: PONG`, two subscribers received once |
| G2 Innings summary | untested (live end-of-innings) | Code implemented (`services/ai/summary.js`, `InningsSummary.jsx`); not yet triggered through full 5-over innings |
| A1 Five badges | pass (KING threshold) | Live Atlas: 5th exact unlocks `KING` once |
| S1 Site basics | partial | `favicon.svg` + per-route titles + `/privacy` + `/terms` + no "Made with AI" tag done; custom domain & `VITE_CONTACT_EMAIL` pending deploy |
