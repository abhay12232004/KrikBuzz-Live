# Implementation Roadmap

## 1. Priority order
M3 and M2, then M1, M4, M6, M7, M5, then A1, G1, G2. (M1 is built early because others depend on it.) A bonus never delays a mandatory item. Cut order if time runs out: animations, admin extras, A1 page polish, G2, G1.

## 2. Phases
| Phase | Work | Depends on | Done when (checkpoint) |
|---|---|---|---|
| 0 Setup (Day 1) | Repo, both apps, Atlas, env, `/api/health` | accounts for Atlas, Groq, Render, Vercel | health returns ok; client loads |
| 1 Auth | User model, signup, login, middleware, seed | 0 | duplicate signup 409; fan gets 403 on admin |
| 2 Scoring | `scoring.js` with unit tests | 0 | 31 legal balls = 5.1; wide, no-ball, strike tests pass |
| 3 Feed | Match, Ball, commitBall, simulator, history API | 2 | 200 balls with no `seq` gap; restart continues |
| 4 Realtime | hub, replay, minimal score page | 3 | disconnect 30 s, reconnect, no gap or duplicate |
| **Early deploy** | Deploy skeleton to Render and Vercel | 4 | `wss` works on the live URL |
| 5 Predictions (Day 2) | windows, submit, evaluate, leaderboard | 1, 3 | late 409; re-run evaluation adds nothing |
| 6 Achievements | stats, unlock, events | 5 | 5th exact unlocks KING once |
| 7 Chat | limit, moderation, broadcast | 1, 4 | 422, 429, 503 paths pass |
| 8 AI | commentary worker, ask, summary | 3, 4 | ball arrives first even with a 5 s fake Groq delay |
| 9 Frontend (Day 3) | design tokens, all pages, states | 4 to 8 | flows pass at 320 and 1280 px |
| 10 Redis | bus, two instances | 4 | section 9 demo of REALTIME_ARCHITECTURE.md |
| 11 Deploy and harden | production, load test, domain | all | checklist in section 4 |
| 12 Walkthrough prep | script, questions, rehearsal | 11 | owner explains each module without help |

Three days is tight for this scope. If Day 1 ends without Phase 4 passing, drop G1 and G2 from the plan until M1 to M7 are complete.

## 3. Test matrix
| Req | Test | Expected |
|---|---|---|
| M1 | duplicate signup, wrong password, bad JWT, fan on simulate, role in signup body | 409, 401, 401, 403, role stays fan |
| M2 | unit tests for every delivery type; unique `seq` | totals match balls |
| M3 | 50 clients; disconnect at 20, rejoin at 25; publish during replay | all get contiguous `seq`; p95 latency < 1000 ms |
| M4 | duplicate, late, exact, near, miss, void over, double evaluation | per scoring table, no double points |
| M5 | valid, abusive, empty, 6 in 10 s, moderation timeout | 201, 422, 400, 429, 503 |
| M6 | every ball ends `ready`; Groq down; unsupported question; prompt injection | templates; refusal |
| M7 | keyboard only, screen reader labels, offline toggle, empty database | all states visible |
| G1 | two instances, kill leader | same streams, takeover |
| G2 | end an innings twice | one summary with 3 lines |
| A1 | thresholds 5, 20 (by seeding stats) | one badge each, near miss ignored |

`scripts/wsLoadTest.js` takes `--url --clients --since --duration`, records first and last `seq`, gaps, duplicates and latency percentiles, and exits non-zero on any gap.

## 4. Deployment milestones
1. **Atlas:** create project and M0 cluster in the region nearest the Render region; create a database user with a long password; Network Access: add Render's outbound IP ranges from the service page (or `0.0.0.0/0` for the demo, with that risk understood); copy the SRV connection string with database name `krikbuzz`.
2. **Render:** web service, root `server`, build `npm ci`, start `npm start`, health check `/api/health`, set env vars, run `npm run seed` once. Choose a non-sleeping instance for submission week.
3. **Vercel:** root `client`, framework Vite, set `VITE_*`, rewrite for SPA routes.
4. **Redis Cloud:** free database, set `REDIS_URL` (use `rediss://` if TLS is enabled).
5. **Domain:** buy a domain; point root or `www` at Vercel and `api.` at Render; update `CLIENT_ORIGINS` and `VITE_*`; redeploy.
6. **Site basics:** favicon, `/privacy`, `/terms`, page titles, no "Made with AI" tag.
7. **Verify on the live URL:** health, signup, live score, replay, prediction result, chat 422, ask, commentary tags, admin, 50-client test, phone on mobile data.

## 5. Things only the owner can provide
Atlas connection string, Groq key, admin email and password, contact email for the legal pages, domain name, hosting accounts, and the submission deadline.
