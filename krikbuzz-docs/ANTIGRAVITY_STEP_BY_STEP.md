# Krikbuzz Live: Start to End Guide (Antigravity)

Is guide mein har step ke saath exact prompt hai. Prompts English mein hain taaki agent ko clear ho. Har step ke baad "Check" khud karo.

## PART A: Setup (aaj, 1 ghanta)

### A1. Tools install karo
- Node.js 24 LTS (nodejs.org se). Check: `node -v`
- Git (git-scm.com). Check: `git --version`
- Postman (REST test ke liye)
- Antigravity IDE (antigravity.google se download)

### A2. Folder aur GitHub repo
```bash
mkdir krikbuzz-live
cd krikbuzz-live
git init
mkdir docs
```
1. Zip ki saari `.md` files (12 files) `docs/` mein copy karo.
2. Is zip ke `antigravity-setup/` folder se `AGENTS.md` project root mein rakho, aur `.agents/` folder bhi root mein rakho. Final structure:
```
krikbuzz-live/
  AGENTS.md
  .agents/skills/phase-checkpoint/SKILL.md
  .agents/skills/explain-hinglish/SKILL.md
  docs/  (12 md files)
```
3. `.gitignore` banao:
```
node_modules/
.env
.env.*
!.env.example
dist/
*.log
.DS_Store
```
4. GitHub par naya repo banao (name `krikbuzz-live`, Private rakho jab tak submit nahi karte). Phir:
```bash
git add .
git commit -m "docs: add project documentation"
git branch -M main
git remote add origin https://github.com/<tumhara-username>/krikbuzz-live.git
git push -u origin main
```
Check: GitHub par `docs/` dikhna chahiye.

### A3. Accounts aur keys (agent ko mat do, sirf `.env` mein rakho)
1. **MongoDB Atlas:** free M0 cluster, Database Access mein user banao, Network Access mein `0.0.0.0/0`, Connect, Drivers se connection string copy karo. Database name `krikbuzz` daalo.
2. **Groq:** console.groq.com par API key banao.
3. **Render, Vercel:** GitHub se sign in karo.
4. Redis Cloud baad mein (Phase 10).

### A4. Antigravity mein project kholo
Antigravity mein `krikbuzz-live` folder kholo. `AGENTS.md` project rules ki tarah load hoti hai, aur `.agents/skills/` ke skills agent use kar sakta hai. Agar skills na dikhein to Antigravity ke Customizations section mein check karo ki workspace skills enabled hain.

### A5. Pehla prompt
```
Read AGENTS.md and docs/ANTIGRAVITY_MASTER_INSTRUCTIONS.md, then every file it lists in order.
Do not write code yet.
Reply with: (1) the project in 5 lines, (2) the 13 roadmap phases, (3) any conflicts or unclear points you found between the documents.
Then wait for my go-ahead.
```
Check: agar agent koi conflict bataye, wo mujhe yahan paste karo.

## PART B: Build, phase by phase

Har phase ka prompt copy karo. Jab agent bol de "done", phir **Check** karo. Pass hone par hi `git commit` aur agla phase.

Har phase ke baad ye prompt bhi chalao:
```
Use the phase-checkpoint skill for this phase.
Then use the explain-hinglish skill and explain what we built.
```

### Phase 0: Project setup
```
Do Phase 0 from docs/IMPLEMENTATION_ROADMAP.md.
Create the client (Vite + React, JavaScript, Tailwind) and server (Express, ES modules) folders exactly as in docs/BACKEND_ARCHITECTURE.md section 1 and docs/UI_PAGES_AND_COMPONENTS.md section 12.
Add .env.example files from docs/TECH_STACK.md section 7. Add GET /api/health.
Do not create a .env with real secrets; I will fill it myself.
```
Tum: `server/.env` banao (`.env.example` copy karke), `MONGODB_URI` aur `JWT_SECRET` (lamba random text) bharo.
**Check:** `cd server && npm run dev`, browser mein `http://localhost:4000/api/health` par `{"status":"ok"}`. `cd client && npm run dev`, page khulna chahiye.

### Phase 1: Authentication
```
Do Phase 1 (auth). Implement the User model, POST /api/auth/signup, POST /api/auth/login, requireAuth, requireRole, validation, and the seed script that creates the admin from ADMIN_EMAIL and ADMIN_PASSWORD.
Follow docs/API_DOCUMENTATION.md exactly. Signup must ignore any role field.
Write tests for: duplicate signup, wrong password, missing fields, invalid JWT.
```
Tum: `.env` mein `ADMIN_EMAIL`, `ADMIN_PASSWORD` daalo, phir `npm run seed`.
**Check (Postman):** signup 201, same email dobara 409, login se `token`, galat password 401.

### Phase 2: Cricket scoring logic
```
Do Phase 2. Implement server/src/services/scoring.js as a pure module with unit tests, following docs/BACKEND_ARCHITECTURE.md section 5.
Tests must cover: 31 legal balls = "5.1", dot, 1, 2, 3, 4, 6, wide, wide with extra runs, no-ball with bat runs, bye, leg bye, wicket, run out, free hit, strike rotation, end of over, innings end at 10 wickets, at the over limit, and in innings 2 when the target is reached.
```
**Check:** `npm test` mein saare tests pass.

### Phase 3: Simulator aur ball storage
```
Do Phase 3. Implement the Match, Ball and PredictionWindow models with the indexes from docs/DATABASE_SCHEMA.md, ballService.commitBall using a MongoDB transaction, the simulator with the lease, the demo match seed, GET /api/matches, GET /api/matches/:id, GET /api/matches/:id/balls and POST /api/matches/:id/simulate (admin only).
The demo match id must be "demo". One ball every 2500 ms, looping forever, seq never resets.
```
**Check:** server chalao, 1 minute baad `GET /api/matches/demo/balls?since=0`: `seq` 1, 2, 3 bina gap. Server restart karo, `seq` wahin se aage badhe. Fan token se `simulate` par 403, admin token se 200.

### Phase 4: WebSocket aur reconnect replay (sabse zaroori)
```
Do Phase 4 exactly as in docs/REALTIME_ARCHITECTURE.md: the /ws endpoint, rooms, ws-ticket auth, the replay-to-live handoff with buffering and dedupe, gap repair, heartbeat, and backpressure.
Also write scripts/wsLoadTest.js with --url --clients --since --duration that reports gaps, duplicates and latency percentiles, and exits non-zero on any gap.
Then build a minimal test page in the client that shows live balls and a Disconnect/Reconnect button.
```
**Check:**
1. Test page kholo, balls aate dikhein.
2. Disconnect dabao, 30 sec ruko, Reconnect dabao. Missed balls sahi order mein aani chahiye, bina duplicate.
3. `node scripts/wsLoadTest.js --url ws://localhost:4000 --clients 50 --duration 60`: 0 gaps, p95 latency 1000 ms se kam.

### Early deploy (Phase 4 ke turant baad)
```
Prepare the deployment config for Render (server) and Vercel (client) as in docs/IMPLEMENTATION_ROADMAP.md section 4. Add client/vercel.json for SPA rewrites. List the exact environment variables I must set on each service. Do not deploy; I will do it.
```
Tum: Render par Web Service banao (root `server`, build `npm ci`, start `npm start`), env vars daalo, `npm run seed` chalao. Vercel par root `client`, `VITE_API_URL` aur `VITE_WS_URL` (wss://) daalo. Render par `CLIENT_ORIGINS` mein Vercel URL daalo.
**Check:** live URL par health aur live balls. Submission week ke liye Render ka paid instance lo, warna free wala sota hai aur simulator ruk jata hai.

### Phase 5: Predictions aur leaderboard
```
Do Phase 5: prediction windows, POST /api/matches/:id/predictions, locking inside the ball transaction, idempotent evaluation, LeaderboardEntry, GET /api/matches/:id/leaderboard, GET /api/matches/:id/predictions/me, the recovery job, and the ws events (window, leaderboard, prediction_result).
Write tests: duplicate prediction, late prediction, exact (10), near (3), miss (0), void over, and running evaluation twice gives no extra points.
```
**Check:** do fan accounts se predictions, ek over ke baad points aur leaderboard sahi.

### Phase 6: Achievements
```
Do Phase 6 per docs/PROJECT_OVERVIEW.md A1 and docs/BACKEND_ARCHITECTURE.md section 10: unlock badges on exact predictions only, never twice, push achievement_unlocked over WebSocket, GET /api/me and GET /api/me/achievements.
Test by setting a test user's exactCorrect to 4 and then scoring one exact prediction.
```

### Phase 7: Chat
```
Do Phase 7 per docs/AI_ARCHITECTURE.md section 4 and docs/API_DOCUMENTATION.md: POST /api/matches/:id/chat and GET chat, the atomic rate limiter (5 per 10 s), blocklist plus Groq moderation with timeout and fallback, 422 for abusive messages (nothing stored or broadcast), 503 when moderation is unavailable, and the chat ws event.
Add tests with a mocked Groq client for: valid, abusive, empty, rate limit, and timeout.
```
Tum: `.env` mein `GROQ_API_KEY`. Pehle `GET https://api.groq.com/openai/v1/models` se confirm karo ki model ids exist karte hain.
**Check (Postman):** 6 messages jaldi se bhejo, 6th par 429; gaali wale message par 422 aur `GET chat` mein wo nahi hona chahiye.

### Phase 8: AI (commentary, Ask, summary)
```
Do Phase 8 per docs/AI_ARCHITECTURE.md: the commentary queue and worker (batching, cache, validation, template fallback, daily cap), POST /api/matches/:id/ask with intents computed in statsService, and the innings summary (G2) with exactly three highlights.
Prove with a test that a ball is broadcast before commentary exists even when the mocked Groq call takes 5 seconds, and that every ball ends with commentary status ready.
```
**Check:** Groq key hata do, ball phir bhi aani chahiye aur "Auto" commentary dikhni chahiye. "Who is the top scorer?" sahi jawab, "Who will win the world cup?" par refusal.

### Phase 9: Frontend
Pehle design tokens aur shared components, phir pages. Ek saath nahi.
```
Do Phase 9a. Implement the design tokens from docs/UI_DESIGN_SYSTEM.md in client/src/index.css, install the fonts, create the ui/ components, AppShell, Navbar, BottomNav, favicon.svg, and the routes from docs/UI_PAGES_AND_COMPONENTS.md section 1 with placeholder pages. Follow the hard rules in UI_DESIGN_SYSTEM.md section 2.
```
```
Do Phase 9b: Login, Signup, Home, and the Match page with ScoreHeader, ConnectionStatus, RecentBalls and LiveFeed, using useMatchSocket from docs/REALTIME_ARCHITECTURE.md section 7. Include loading, empty and error states.
```
```
Do Phase 9c: PredictionPanel, MiniLeaderboard, Leaderboard page, FanChat, AskTheMatch, InningsSummary, with all states from the docs.
```
```
Do Phase 9d: Profile, Achievements, Admin, Privacy and Terms pages (use the exact content in UI_PAGES_AND_COMPONENTS.md sections 10 and 11), NotFound, toasts for achievements, and the accessibility checklist in section 13.
```
**Check:** Chrome DevTools mein device toolbar se 320, 390, 768, 1280 px dekho. Sirf keyboard (Tab) se poora flow chalao. DevTools Network mein "Offline" karke dekho ki reconnecting banner aata hai.

### Phase 10: Redis (G1), sirf jab M1 se M7 pass hon
```
Do Phase 10 per docs/REALTIME_ARCHITECTURE.md section 9: implement eventBus.js with the in-process and Redis modes, publish-only-through-subscription, user-targeted events, and instance lease takeover.
Give me the exact commands to run two instances on ports 4000 and 4001, and extend wsLoadTest.js to connect clients to both and verify identical seq streams.
```
Tum: Redis Cloud par free database banao, `REDIS_URL` daalo.
**Check:** 2 terminal, 2 instances, dono ke clients ko same balls; leader instance band karo, dusra 8 sec mein simulator sambhal le.

### Phase 11: Deploy aur harden
```
Do Phase 11. Review the whole project against the checklist in docs/ANTIGRAVITY_MASTER_INSTRUCTIONS.md section 5 and docs/IMPLEMENTATION_ROADMAP.md section 3. For each item say pass, fail, or untested, with evidence. Fix failures. Do not mark anything as pass without running it.
Also check: no secrets in git history, CORS only allows my domain, rate limits are on, and the logs do not print tokens or passwords.
```
Tum: custom domain Vercel (frontend) aur `api.` subdomain Render (backend) par lagao, phir `CLIENT_ORIGINS`, `VITE_API_URL`, `VITE_WS_URL` update karke dono redeploy.
**Check (live URL par, phone par mobile data se bhi):** signup, live score, disconnect aur replay, prediction result, chat 422, Ask, admin, 50-client load test.

### Phase 12: Walkthrough ki taiyari
```
Use the explain-hinglish skill and prepare my 20 minute walkthrough per docs/ANTIGRAVITY_MASTER_INSTRUCTIONS.md section 7: a simple English script by minute, Hinglish concept notes, click-by-click demo steps, a file-by-file explanation, 30 likely evaluator questions with answers that match our actual code, hard follow-ups, and an honest limitations list. Save it as docs/WALKTHROUGH.md.
```
Phir khud 2 baar bina dekhe bolkar practice karo.

## PART C: Jab kuch atke
| Problem | Kya karo |
|---|---|
| Agent docs se hat raha hai | "Re-read docs/<file>. Your change conflicts with section X. Revert to the documented design." |
| Bug samajh nahi aa raha | Error ka poora text paste karo: "Find the root cause first, do not guess. Explain it simply, then fix it." |
| Agent bahut saari files badal raha hai | "Stop. List what you will change and why. Wait for my approval." |
| Test fail par agent bol raha "done" | "Show me the command and the raw output." |
| Kuch toot gaya | `git log`, `git checkout <commit>`. Isliye har phase ke baad commit karo |

## PART D: Har phase ke baad ye 3 kaam
1. `git add . && git commit -m "phase N: <naam>"` aur `git push`
2. `docs/PROGRESS.md` mein update dekho
3. Hinglish explanation padho aur khud ko bolkar samjhao

## Kya agent nahi kar sakta (tumhe karna hai)
Accounts banana, secrets `.env` mein daalna, Render aur Vercel mein deploy click, domain kharidna, aur live URL par phone se test.
