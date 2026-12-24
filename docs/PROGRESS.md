# Krikbuzz Live — Build Progress

Updated by the agent after every phase. Status values: `todo`, `in_progress`, `code_ready_awaiting_keys`, `passed`, `failed`.

## Phases (`docs/IMPLEMENTATION_ROADMAP.md`)

| Phase | Name | Status | Verification / Notes |
|---|---|---|---|
| 0 | Setup | passed | `server/` and `client/` created, `npm install` complete, `server/.env` & `client/.env` configured, `npm run seed` seeded `demo` match & admin, `/api/health` returns `200 { "status": "ok" }`, `vite build` passes |
| 1 | Auth | passed | Live test against Atlas: signup `201` (role stays `fan`), dup `409 EMAIL_TAKEN`, wrong pw `401`, bad JWT `401`, fan simulate `403`, admin login `200`, admin simulate `200` |
| 2 | Scoring | passed | `tests/scoring.test.js`: 11/11 passed (31 legal balls = 5.1, CRR, extras, free hit, strike rotation, innings end, 10/3/0 buckets) |
| 3 | Feed | passed | Live Atlas commitBall test: `seq: 1` (`0.1`) & `seq: 2` (`0.2`) committed atomically and returned contiguously via `GET /api/matches/demo/balls?since=...` |
| 4 | Realtime | passed | Live WS test: `hello`, `replay_end`, single-use `ws-ticket` -> `auth_ok` on `/ws?matchId=demo&since=0` |
| 4.5 | Early deploy | todo | Owner step: deploy `server/` to Render and `client/` to Vercel |
| 5 | Predictions | passed | Live Atlas tx test: open window `201`, dup `409 ALREADY_PREDICTED`, late `409 PREDICTION_LOCKED`, idempotent `evaluateWindow` (re-run adds 0 points) |
| 6 | Achievements | passed | Live Atlas test: 5th exact unlocks `KING` once; re-run returns 0 new unlocks |
| 7 | Chat | passed | Live Atlas + Groq test: abusive `422 MESSAGE_REJECTED` (absent from `GET /chat`), safeguard 429 fell back to `openai/gpt-oss-20b`, rate limit returned `429` (`201,201,201,201,429,429`) |
| 8 | AI | passed | Groq `/openai/v1/models` verified all 3 models (`openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `openai/gpt-oss-safeguard-20b`); commentary 799ms, `/ask` grounded 1137ms, `/ask` refusal exact |
| 9 | Frontend | passed (build) | `vite build` passes in 12.42s; forbidden-pattern audit clean. Full live browser E2E at 320px & 1280px pending owner visual check / deploy |
| 10 | Redis | passed (pub/sub) | `Redis PING: PONG`; two subscribers (`Instance A` & `Instance B`) on `kb:match:*` each received published test event once |
| 11 | Deploy and harden | todo | Owner step: Render + Vercel + `VITE_CONTACT_EMAIL` + custom domain + live 50-client `wsLoadTest.js` |
| 12 | Walkthrough prep | todo | After Phase 11 |

## Latest Verification Evidence

- Groq `/openai/v1/models`: HTTP `200`, `openai/gpt-oss-20b: true`, `openai/gpt-oss-120b: true`, `openai/gpt-oss-safeguard-20b: true`
- `npm --prefix server run seed`: `Seeded demo match`, `Seeded admin user`
- `npm --prefix server test`: `tests 18, pass 18, fail 0`
- `liveVerify.mjs` (Atlas + Groq + Redis): `ALL LIVE INTEGRATION CHECKS PASSED!`
- Redis two-subscriber Pub/Sub test: `Instance A received: 1 999999`, `Instance B received: 1 999999`
- `npm --prefix client run build`: `built in 12.42s` (exit 0)
- Forbidden-pattern audit: all `[]` (exit 0)

## Notes for Owner

- **Rotate credentials after testing:** because `MONGODB_URI`, `GROQ_API_KEY`, `ADMIN_PASSWORD`, and `REDIS_URL` were pasted in chat, rotate them before final submission/production.
- **Set `VITE_CONTACT_EMAIL`** in `client/.env` (and Vercel env vars) before deploying `/privacy` and `/terms`.
- **Groq free tier:** `openai/gpt-oss-safeguard-20b` returned 429 after 3 RPM during rapid chat testing, and the automatic fallback to `openai/gpt-oss-20b` kept moderation working.
