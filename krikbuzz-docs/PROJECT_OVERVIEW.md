# Krikbuzz Live: Project Overview

## 1. Problem statement
India watches cricket on its phone. During a match many fans open the same screen at once. The score must reach everyone in under one second. A fan who loses network must catch up without missing a ball. The app should feel alive through commentary, predictions, leaderboards, fan chat and AI questions.

## 2. What we build
A mobile-first live match centre for a simulated cricket match. The backend generates the cricket data itself; no external cricket API is used.

| Part | Job |
|---|---|
| Web client (React) | Shows score, feed, predictions, leaderboard, chat, AI answers, achievements |
| REST API (Express) | Auth, matches, balls, predictions, chat, AI questions, admin |
| WebSocket hub (`ws`) | Pushes every ball and other live events |
| Simulator | Backend process that bowls one delivery every 2.5 s, forever |
| MongoDB Atlas | Permanent storage |
| Groq | Commentary, answer wording, chat moderation, innings summary |
| Redis (G1) | Carries events between two backend instances |

## 3. The demo match
| Property | Value |
|---|---|
| Match id | `demo` (string `_id`) |
| Teams | Mumbai Monsoons (`MUM`) vs Delhi Comets (`DEL`). Fictional teams and players |
| Format | 2 innings of 5 overs each (`MATCH_OVERS=5`), 10 wickets |
| Speed | One delivery every 2500 ms (`SIM_INTERVAL_MS`), never slower than 3000 ms, no breaks |
| Looping | After innings 2 a new **cycle** starts. `seq` keeps increasing and never resets |
| Label | The UI always shows the text "Simulated match" |

Why fictional names: the reference mockups use real teams and players, and a simulator would invent statistics about real people. Why 5 overs: one cycle lasts about 3 minutes, so an evaluator can watch a whole innings, its summary and several prediction results.

## 4. User roles
| Role | How created | Can do |
|---|---|---|
| Visitor | No account | Watch live score, balls, commentary, leaderboard, read chat, use Ask the Match |
| Fan | Signup (always `fan`) | Visitor rights, plus predict, chat, profile, achievements |
| Admin | `npm run seed` from `ADMIN_EMAIL` and `ADMIN_PASSWORD` | Fan rights, plus simulator control |

The role is read from the database on the server. A `role` field sent by a client is ignored.

## 5. Functional requirements
### M1 Authentication and roles (mandatory)
- M1.1 Signup and login. M1.2 Passwords hashed with bcrypt (cost 12). M1.3 JWT bearer tokens. M1.4 Roles `fan` and `admin`. M1.5 Server-side role check. M1.6 Only admins reach `POST /api/matches/:id/simulate`.

### M2 Live feed and data model (mandatory)
- M2.1 Every delivery is persisted. M2.2 Unique increasing `seq` per match. M2.3 Scoreboard is correct: runs, wickets, overs, legal balls, run rate, innings, batting team, bowling team, striker, non-striker, bowler. M2.4 Ball history API. M2.5 Handles 0, 1, 2, 3, 4, 6, wicket, wide, no-ball, bye, leg bye.
- Overs are derived from legal balls only: 31 legal balls = `5.1`.

### M3 Realtime WebSocket (mandatory, 20 points)
- M3.1 Endpoint `/ws?matchId=<id>&since=<seq>`. M3.2 Every ball has `seq`. M3.3 Every connected fan gets every ball. M3.4 Delivery under 1 s. M3.5 Reconnect sends last `seq`. M3.6 All missed balls returned. M3.7 Ascending order. M3.8 No loss during replay-to-live handoff. M3.9 Client ignores duplicates.

### M4 Predictions and leaderboard (mandatory, 15 points)
- M4.1 Buckets `0-5`, `6-10`, `11+` for the runs in the upcoming over, extras included.
- M4.2 One prediction per fan per innings and over (per match cycle).
- M4.3 Locked when the over starts (its first delivery is saved).
- M4.4 Evaluated after the over completes. M4.5 Exact = 10, next-nearest = 3, otherwise 0. M4.6 Live leaderboard. M4.7 Server computes everything. M4.8 Unique index plus idempotent scoring.
- Incomplete over (innings ends before 6 legal balls): prediction is `void`, 0 points, excluded from statistics.

| Predicted \ Actual | 0-5 | 6-10 | 11+ |
|---|---|---|---|
| 0-5 | 10 | 3 | 0 |
| 6-10 | 3 | 10 | 3 |
| 11+ | 0 | 3 | 10 |

### M5 Fan chat (mandatory, 10 points)
- M5.1 Authenticated messages per match. M5.2 Persisted. M5.3 Broadcast live. M5.4 Max 5 messages per 10 s per fan (HTTP 429). M5.5 AI moderation before storage. M5.6 Abusive message returns HTTP 422 and is never stored or broadcast. M5.7 Moderation failure never affects the live feed.

### M6 AI features (mandatory, 18 points)
- M6.1 One commentary line for every ball, from ball data only. M6.2 Ball is broadcast before commentary exists. M6.3 `POST /api/matches/:id/ask` answers from stored data. M6.4 No invented numbers. M6.5 Refuses what the data cannot answer.

### M7 Product quality (mandatory, 15 points)
- M7.1 Mobile-first. M7.2 Loading, empty, error, disconnected, reconnecting states. M7.3 Keyboard access. M7.4 Screen reader basics. M7.5 Labelled forms. M7.6 Good contrast. M7.7 No clutter.

### G1 Redis Pub/Sub (additional)
Two backend instances; a fan on either receives every event, without duplicates.

### G2 AI innings summary (additional)
Exactly three highlights at each innings end, from stored data.

### A1 Achievements (our additional feature)
Lifetime count of **exact** predictions across all matches. Near misses never count.

| Code | Title | Exact predictions needed |
|---|---|---|
| `KING` | Prediction King | 5 |
| `MASTER` | Prediction Master | 20 |
| `CHAMPION` | Cricket Champion | 100 |
| `LEGEND` | Prediction Legend | 500 |
| `ORACLE` | Cricket Oracle | 1000 |

### S1 Site basics (our additional requirements)
Favicon, Privacy Policy page, Terms page, custom domain, no "Made with AI" tag.

## 6. Out of scope
Social login, forgot password, "remember me", light theme, season leaderboards, user management, analytics charts, upcoming fixtures, payments, real cricket data. Several appear in the reference mockups and are deliberately not built.
