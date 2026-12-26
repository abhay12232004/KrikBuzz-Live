# Krikbuzz Live

A mobile-first real-time cricket match centre for a simulated 5-over match (`Mumbai Monsoons` vs `Delhi Comets`). Built in plain JavaScript (ES modules) with Express, WebSockets (`ws`), MongoDB Atlas, Redis Pub/Sub, Groq AI, and React.

**Live demo:** https://krikbuzz-live-gray-eight.vercel.app/  
**Architecture overview:** [ARCHITECTURE.md](./ARCHITECTURE.md)

> This application runs a simulated match with fictional teams and players (`MUM` vs `DEL`, match id `demo`) and always displays a `Simulated match` label. No external cricket API is used.

## Features

- **Authentication & roles (M1):** Signup/login with `bcrypt` (cost 12) and HS256 JWT. Roles (`fan`, `admin`) are stored and enforced on the server; client-supplied `role` fields are ignored.
- **Sequenced live feed (M2):** Backend simulator bowls every 2.5 seconds (`SIM_INTERVAL_MS=2500`). Every delivery is stored with a unique, monotonically increasing `seq` per match. Pure rules in `server/src/services/scoring.js` handle dot, 1, 2, 3, 4, 6, wickets, wides, no-balls, free hits, byes, leg-byes, strike rotation, bowler rotation, and accurate run rates derived from legal balls only (`31` legal balls = `5.1`).
- **Real-time WebSocket & replay (M3):** `/ws?matchId=<id>&since=<seq>` pushes balls live and replays every missed delivery in ascending order with zero gaps or duplicates before transitioning to live updates. Authenticated personal events use single-use tickets (`POST /api/ws-ticket`) sent in the first WS message so JWTs never appear in URLs.
- **Over predictions & leaderboard (M4):** Before an over starts, fans pick a runs bucket (`0-5`, `6-10`, `11+`). One prediction per fan per over per cycle, locked inside the ball transaction when the over starts, scored idempotently after completion (`10` exact, `3` near, `0` miss, `void` if incomplete), with live unique leaderboard rankings.
- **Moderated fan chat (M5):** Persistent per-match chat with an atomic MongoDB sliding-window rate limit (`5` messages per `10` seconds, HTTP `429` + `Retry-After`) and pre-storage moderation (local blocklist + Groq moderation + fallback model). Abusive messages return HTTP `422` and are never stored or broadcast; moderation outages fail closed (`503`).
- **Grounded AI features (M6):**
  - **Ball commentary:** Asynchronous, batched, cached by SHA-256 of ball facts, validated against ball data, with labelled `Auto` template fallback. Never blocks ball commit or broadcast.
  - **Ask the Match (`POST /api/matches/:id/ask`):** Server computes stats from MongoDB; the model only classifies intent and rephrases verified facts. Unanswerable questions and prompt injections return `"I can't answer that from this match's data."`.
- **Multi-instance scaling (G1):** Redis Pub/Sub via `eventBus.js` keeps multiple server instances in sync with a MongoDB `SimulatorLease` for single-leader simulation. Runs in local single-instance mode when `REDIS_URL` is empty.
- **Innings summaries (G2):** Generates exactly three grounded highlights once per completed innings.
- **Achievements (A1):** Five lifetime badges unlocked strictly from exact predictions (`KING` 5, `MASTER` 20, `CHAMPION` 100, `LEGEND` 500, `ORACLE` 1000).
- **Responsive UI & site basics (M7, S1):** Mobile-first React + Tailwind CSS v4 interface tested at 320, 390, 768, and 1280 px with loading/empty/error/offline/reconnecting states, keyboard navigation, ARIA live announcements, `prefers-reduced-motion`, custom favicon, per-route titles, `/privacy`, and `/terms`.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend (`client/`) | React 19, Vite, React Router 7, Tailwind CSS v4, Axios, Lucide React, Framer Motion, self-hosted Barlow & Barlow Condensed fonts |
| Backend (`server/`) | Node.js 24 LTS, Express 5, `ws`, Mongoose, MongoDB Atlas, `jsonwebtoken`, `bcrypt`, `zod`, `groq-sdk`, `ioredis`, `helmet`, `cors`, `express-rate-limit` |
| Testing | Node built-in `node:test`, `supertest`, custom WebSocket load test (`server/scripts/wsLoadTest.js`) |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas, Redis Cloud, Groq API |

## Project Structure

```text
client/
  public/                 favicon.svg, hero-stadium.jpg
  src/
    components/           layout, score, feed, prediction, leaderboard, chat, ask, achievements, ui
    context/              AuthContext.jsx, ToastContext.jsx
    hooks/                useAuth.js, useMatch.js, useMatchSocket.js
    pages/                Home, Match, Leaderboard, Login, Signup, Profile, Achievements, Admin, Privacy, Terms, NotFound
    services/             api.js, authService.js, matchService.js
    utils/                constants.js, format.js, mergeBalls.js
server/
  scripts/                seed.js, wsLoadTest.js
  src/
    config/               env.js, db.js, constants.js, teams.js, achievements.js
    controllers/          auth, match, prediction, chat, ask, admin, me
    jobs/                 commentaryWorker.js, recovery.js
    middleware/           requireAuth, optionalAuth, requireRole, validate, loadMatch, chatRateLimit, errorHandler
    models/               13 Mongoose schemas (User, Match, Ball, Prediction, PredictionWindow, etc.)
    routes/               health, auth, matches, me, wsTicket
    services/             scoring, ballService, predictionService, achievementService, leaderboardService, chatService, statsService, eventBus, ai/*
    simulator/            engine.js, outcome.js, lease.js
    websocket/            hub.js, connection.js, replay.js, tickets.js
  tests/                  scoring, health, ai_offline, auth, feed_replay, prediction, chat, ai
docs/                     API_DOCUMENTATION.md, DATABASE_SCHEMA.md, REALTIME_ARCHITECTURE.md, AI_ARCHITECTURE.md, DEPLOY_CHECKLIST.md, WALKTHROUGH.md, screenshots/
```

## Local Setup

1. **Install dependencies** in both apps:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

2. **Create environment files** from the examples (never commit `.env`):
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Key variables in `server/.env`: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGINS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GROQ_API_KEY`, and optional `REDIS_URL`.  
   Key variables in `client/.env`: `VITE_API_URL`, `VITE_WS_URL`, `VITE_CONTACT_EMAIL`.

3. **Seed the demo match and admin account** (requires `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`):
   ```bash
   npm run seed
   ```

4. **Start both servers:**
   ```bash
   npm run dev:server   # http://localhost:4000
   npm run dev:client   # http://localhost:5173
   ```

## Verification & Tests

Run the full server suite and client production build:

```bash
npm test
npm run build
```

Load test the WebSocket hub with 50 concurrent clients:

```bash
node server/scripts/wsLoadTest.js --url ws://localhost:4000/ws?matchId=demo --clients 50 --duration 90
```

Measured local results (against MongoDB Atlas and Redis Cloud):
- `npm --prefix server test`: `39 / 39` passed across `8` test suites (`chat.test.js` and `ai.test.js` mock only the `api.groq.com` HTTP call via `globalThis.fetch`; database, WebSockets, transactions, and replay run live).
- 50-client 90 s `wsLoadTest.js`: `0` gaps, `0` duplicates, `p50: 187 ms`, `p95: 596 ms`, `p99: 759 ms` (a shorter cold-start 30 s run measured `p50: 540 ms`, `p95: 2028 ms`, still with `0` gaps and `0` duplicates).
- Two-instance Redis Pub/Sub takeover test (`ports 4010 & 4011`): identical contiguous `seq` streams on both instances, and automatic simulator continuation on the surviving instance after stopping the leader.

## Key API Endpoints

| Method | Route | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Liveness check (`{ "status": "ok" }`, no DB call) |
| `POST` | `/api/auth/signup` | Public | Register fan account (`role` field ignored) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive HS256 JWT |
| `GET` | `/api/matches` | Public | List matches |
| `GET` | `/api/matches/:id` | Public | Match detail, scoreboard, recent 30 balls, open window |
| `GET` | `/api/matches/:id/balls?since=<seq>` | Public | Forward ball history for catch-up |
| `GET` | `/ws?matchId=<id>&since=<seq>` | Public | Live WebSocket stream + ordered replay |
| `POST` | `/api/ws-ticket` | User | Issue 30 s single-use WebSocket auth ticket |
| `POST` | `/api/matches/:id/predictions` | User | Submit prediction for an open over |
| `GET` | `/api/matches/:id/leaderboard` | Optional | Ranked match leaderboard |
| `POST` | `/api/matches/:id/chat` | User | Rate-limited, moderated live chat message |
| `POST` | `/api/matches/:id/ask` | Public (IP-limited) | Grounded match Q&A |
| `POST` | `/api/matches/:id/simulate` | Admin | `start`, `stop`, `ball`, or `reset` simulator |

Full contract: [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md).

## Feature Status

| Requirement | Status | Summary |
|---|---|---|
| M1 Auth & roles | Done | Signup/login, `bcrypt` (cost 12), HS256 JWT, `fan`/`admin` enforced server-side (`auth.test.js` 6/6) |
| M2 Live feed & data model | Done | Sequenced deliveries, pure `scoring.js`, legal-ball overs (`31 = 5.1`) & run rate (`scoring.test.js` 11/11, `feed_replay.test.js`) |
| M3 Real-time WebSocket | Done | Ordered replay, race-safe buffer flush, 50-client 90 s test (`0` gaps, `0` dupes, `p95: 596 ms`) |
| M4 Predictions & leaderboard | Done | One per over per cycle, lock-safe tx, idempotent `10/3/0`/`void` scoring, unique ranks (`prediction.test.js` 5/5) |
| M5 Fan chat | Done | Persistent chat, atomic `5 / 10 s` rate limit (`429`), pre-store moderation (`422`), fail-closed `503` (`chat.test.js` 4/4) |
| M6 AI features | Done | Async batched/cached commentary + `Auto` templates; grounded `/ask` with digit check & refusal (`ai.test.js` 3/3) |
| M7 Product quality | Done | Mobile-first UI (320/390/768/1280 px), loading/empty/error/offline/reconnecting states, keyboard & ARIA basics |
| G1 Redis Pub/Sub | Done | Cross-instance sync via `eventBus.js` + `SimulatorLease` leader takeover demonstrated locally (`ports 4010 & 4011`) |
| G2 Innings summary | Done | Exactly 3 highlights upserted once per completed innings (`ai.test.js` + live simulator) |
| A1 Achievements | Done | Five lifetime exact-prediction badges (`KING` through `ORACLE`), no duplicate unlocks |
| S1 Site basics | Done (custom domain optional) | Custom favicon, per-route titles, `/privacy`, `/terms`, no "Made with AI" tag |

## Test Logins

No real passwords are committed to this repository.

- **Visitor (no login):** Watch live score, ball-by-ball feed, commentary, leaderboard, read fan chat, and use Ask the Match.
- **Fan account:** Create any test account directly on `/signup` (or `POST /api/auth/signup`). Every signup is assigned role `fan` on the server; any client-sent `role` field is ignored.
- **Admin account:** Created by running `npm run seed` using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` values configured in `server/.env` (or Render environment variables). Admins can access `/admin` and `POST /api/matches/:id/simulate`.

## Environment Files

- Backend template: [server/.env.example](./server/.env.example)
- Frontend template: [client/.env.example](./client/.env.example)

## AI Usage Log

### 1. Runtime AI inside the application (Groq API)
| Task | Env var | Default model | Guardrail / Fallback |
|---|---|---|---|
| Ball commentary | `GROQ_COMMENTARY_MODEL` | `openai/gpt-oss-20b` | Async batching (6 balls / 8 s), SHA-256 cache, digit/name/outcome check, `Auto` template fallback |
| Ask the Match & innings summary | `GROQ_ANSWER_MODEL` | `openai/gpt-oss-120b` | Server computes facts; model only classifies/rephrases; regex digit check + fixed refusal on mismatch |
| Chat moderation | `GROQ_MODERATION_MODEL` | `openai/gpt-oss-safeguard-20b` | Local blocklist first; `2500 ms` timeout; falls back to `openai/gpt-oss-20b` (`2000 ms`); fails closed (`503`) |

### 2. Development assistance
- AI coding assistance (Antigravity) was used to scaffold code, write unit/integration test suites, refine UI styling/assets (including `client/public/hero-stadium.jpg`), and draft documentation.
- All endpoints, scoring rules, test results, and git history were verified directly with real commands against MongoDB Atlas, Redis Cloud, Groq, and local/browser runs.

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design, replay algorithm, consistency guarantees, scaling limits
- [docs/DEPLOY_CHECKLIST.md](./docs/DEPLOY_CHECKLIST.md) — Render & Vercel configuration
- [docs/WALKTHROUGH.md](./docs/WALKTHROUGH.md) — 20-minute walkthrough notes and Q&A
