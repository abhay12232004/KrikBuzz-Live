# Krikbuzz Live: 20-Minute Walkthrough Script & Hinglish Guide

> Ye document strictly **as-built code** ko describe karta hai. Koi bhi planned ya unbuilt feature ko "done" nahi likha gaya hai.

## 0. Hinglish One-Line Analogy (Start karne se pehle)

Socho ek cricket notebook hai jisme har delivery ke liye next page number (`seq`: 1, 2, 3, ...) likha jata hai. Backend simulator ek umpire/scorer ki tarah har 2.5 second mein ek delivery MongoDB Atlas transaction ke andar save karta hai. WebSocket hub har fan ko live page bhejta hai. Agar kisi fan ka internet cut jaye aur wo bole "maine page 20 tak padha hai" (`?since=20`), to server bina ek bhi ball miss kiye ya duplicate kiye page 21 se sab replay kar deta hai.

---

## 1. 20-Minute Walkthrough Timeline

| Minutes | Topic | Kya dikhana / bolna hai |
|---|---|---|
| **0 to 2** | Problem, Overview, Stack | Mobile-first live cricket match centre (`MUM` vs `DEL`, 5 overs per innings, fictional players, `"Simulated match"` label). Pure JavaScript (Node 24 LTS, Express, `ws`, Mongoose, React, Vite, Tailwind v4, Groq SDK, `ioredis`). |
| **2 to 5** | Architecture | Layered backend: `route -> middleware -> controller -> service -> model`. Pure cricket rules sirf `scoring.js` mein. AI call **kabhi** ball commit ya broadcast ke andar nahi hoti. |
| **5 to 9** | Simulator, `seq`, Disconnect & Replay | `commitBall()` transaction: `Match.lastSeq + 1` with optimistic filter `{_id, lastSeq: seq-1}` + unique index `{matchId, seq}`. Demo: `/match/demo` open karo, DevTools Offline toggle karo 10 sec, Online wapas lao, dekho `"Catching up"` aur zero gaps/duplicates. |
| **9 to 12** | Predictions, Leaderboard, Badges | Buckets `0-5`, `6-10`, `11+`. Exact = 10, near = 3, miss = 0, incomplete over = `void`. Unique index `{userId, matchId, cycle, innings, over}`. Idempotent `evaluateWindow()` (`status: 'pending'` filter inside transaction). Lifetime exact badges: `KING (5)`, `MASTER (20)`, `CHAMPION (100)`, `LEGEND (500)`, `ORACLE (1000)`. |
| **12 to 14** | Fan Chat, Rate Limit, Moderation | Flow: `requireAuth -> validate -> chatRateLimit (5 / 10s atomic pipeline) -> moderateMessage (local blocklist -> Groq safeguard -> fallback gpt-oss-20b -> fail-closed 503) -> store -> broadcast`. Abusive message returns `422` and **never** enters DB or `GET /chat`. |
| **14 to 17** | Commentary, Ask the Match, Summary | Commentary worker leader-only, batched (6 balls ya 8 s), cached by SHA-256 of ball facts, template fallback (`"Auto"` tag). `POST /api/matches/:id/ask`: code calculates stats (`statsService.js`), model sirf wording karta hai aur number check reject karta hai koi bhi invented digit. Refusal: `"I can't answer that from this match's data."`. |
| **17 to 19** | Redis & Scaling to 100k | `eventBus.js`: `REDIS_URL` empty ho to local `EventEmitter`; set ho to Redis Cloud Pub/Sub (`kb:match:*`). Publisher locally deliver nahi karta, taaki double delivery na ho. First bottleneck at 100k: single Node process socket fan-out + reconnect storms + hot `PredictionWindow.entries` document. |
| **19 to 20** | Done, Limits, Next Steps | Honest limits: Groq free-tier quota (safeguard model 3 RPM), Render free tier sleeps, JWT in `localStorage` exposed if XSS bug exists, no load claim beyond our `wsLoadTest.js` run. |

---

## 2. Click-by-Click Live Demo Checklist

1. **Home (`/`)**: Show `"Simulated match"` tag, flat vector SVG pitch & ball hero, live match card (`MUM`/`DEL`), 10/3/0 scoring cards.
2. **Match Page (`/match/demo`)**:
   - Point out `ScoreHeader`, `RecentBalls` (Last 12), `LiveFeed` (`AI` vs `Auto` commentary tags), `ConnectionStatus` green `"Live"` dot.
   - Open DevTools -> Network -> **Offline** for 10 seconds -> show offline banner -> switch back to **Online** -> show catch-up replay with no gap or duplicate.
3. **Auth & Role Check**:
   - Open `/signup`, create a fan account (server ignores any `role` field).
   - Try calling `POST /api/matches/demo/simulate` with fan token -> `403 FORBIDDEN`.
4. **Prediction Flow**:
   - Predict the open over (`0-5`, `6-10`, or `11+`), verify button locks and shows `"Your pick: ..."`.
   - Submit again -> `409 ALREADY_PREDICTED`. After over starts -> `409 PREDICTION_LOCKED`.
5. **Fan Chat**:
   - Send a normal message -> `201`, appears live.
   - Send `"you are an idiot"` -> `422 MESSAGE_REJECTED`, refresh page -> message is NOT in chat history.
   - Send 6 messages fast -> `429 RATE_LIMITED` with `Retry-After`.
6. **Ask the Match**:
   - Click `"What is the run rate?"` -> grounded answer from stored data.
   - Ask `"Who will win tomorrow IPL match?"` -> `"I can't answer that from this match's data."`.
7. **Admin Dashboard (`/admin`)**:
   - Login as admin -> show live `status`, `cycle`, `innings`, `score`, `lastSeq`, `sockets`, `queueLength`, `aiCallsToday`, `redis: on`.
   - Test `Stop`, `Bowl one ball`, `Start`.

---

## 3. Core Files Map (One Line Each)

| File | Kaam (Simple Hinglish) |
|---|---|
| `server/src/services/scoring.js` | Pure cricket rules (`applyDelivery`, `formatOvers`, `calcRunRate`, `runsToBucket`, `scorePrediction`). No DB. |
| `server/src/services/ballService.js` | MongoDB transaction mein ball save karta hai, `seq` deta hai, windows update karta hai; AI **baad mein** enqueue hota hai. |
| `server/src/simulator/engine.js` | Self-scheduling `setTimeout` loop (no overlapping ticks), admin actions `start/stop/ball/reset`. |
| `server/src/simulator/lease.js` | `SimulatorLease` collection se single leader elect karta hai (8 s TTL) taaki 2 instances double bowl na karein. |
| `server/src/websocket/hub.js` | `ws` server (`noServer: true`), origin check, rooms, 10 s heartbeat gap repair, 30 s ping/pong. |
| `server/src/websocket/replay.js` | Subscribe-first `catchUp()`, buffer flush, dedupe (`seq <= lastSent`), gap repair (`seq > lastSent + 1`). |
| `server/src/websocket/tickets.js` | Single-use 32-byte WS auth ticket (SHA-256 hash stored for 30 s, consumed via `findOneAndDelete`). |
| `server/src/services/predictionService.js` | `submitPrediction` tx (window lock conflict) aur idempotent `evaluateWindow` (`status: 'pending'`). |
| `server/src/services/achievementService.js` | Exact predictions count se `KING..ORACLE` unlock karta hai (`'achievements.code': {$ne: code}`). |
| `server/src/middleware/chatRateLimit.js` | Atomic MongoDB aggregation-pipeline sliding window (`5` hits per `10s`). |
| `server/src/services/ai/moderation.js` | Local blocklist -> Groq safeguard -> fallback `gpt-oss-20b` -> fail-closed `503`. |
| `server/src/services/ai/commentary.js` | Batched facts-only prompt, SHA-256 cache, digit/name/outcome validation, template fallback. |
| `server/src/services/ai/ask.js` | Intent detection + `statsService.js` computation + number-checked rewording + refusal. |
| `server/src/services/ai/summary.js` | Exactly 3 highlights (top scorer, best bowler/economy, turning point over), upserted once per innings. |
| `server/src/services/eventBus.js` | Local `EventEmitter` (no Redis) ya `ioredis` Pub/Sub (`kb:match:*`). |
| `client/src/hooks/useMatchSocket.js` | Exponential backoff + jitter, dedupe, gap reconnect, `online`/`offline`/`visibilitychange`, WS ticket auth. |

---

## 4. 30 Likely Evaluator Questions & Honest Code-Accurate Answers

1. **Replay mein ball lose kyun nahi hota?**
   `hub.js` pehle `room.add(client)` synchronously karta hai (kisi bhi `await` se pehle), phir DB query karta hai. Query ke beech jo balls aate hain wo `client.buffer` mein store hote hain, phir dedupe (`seq <= lastSent`) ke saath flush hote hain.
2. **Duplicate balls kaise rokte ho?**
   Server side: `replay.js` `if (event.seq <= client.lastSent) return;`. Client side: `useMatchSocket.js` `if (msg.seq <= lastSeqRef.current) return;` aur `mergeBalls()` Map keyed by `seq`.
3. **Ordering kaise guarantee hoti hai?**
   `ballService.js` per-match promise mutex (`withMatchLock`) aur MongoDB transaction (`lastSeq: prevSeq` filter + unique index `{matchId, seq}`) use karta hai.
4. **WebSocket kyun, polling kyun nahi?**
   Under 1 second push delivery ke liye WebSocket persistent bidirectional connection deta hai aur Har 2.5s ball par unnecessary HTTP headers/queries bachata hai.
5. **Agar server restart ho jaye to `seq` kya hota hai?**
   `seq` MongoDB `Match.lastSeq` se read hota hai aur kabhi reset nahi hota. Naya cycle ya restart same increasing sequence continue karta hai.
6. **JWT URL mein kyun nahi bhejte?**
   URL logs/history mein leak ho sakta hai. Hum `POST /api/ws-ticket` se 30 s single-use random ticket lete hain aur socket open hone ke baad first message `{type: "auth", ticket}` bhejte hain.
7. **Run rate `124/3` in `11.1` overs kaise calculate hota hai?**
   Decimal `11.1` se divide karna galat hai. `scoring.js` `legalBalls` use karta hai: `round2((runs * 6) / legalBalls)` (e.g. `124 * 6 / 67 = 11.10`).
8. **Overs `5.1` kaise derive hota hai?**
   `Math.floor(legalBalls / 6) + '.' + (legalBalls % 6)`. Wides aur no-balls `legalBalls` nahi badhate.
9. **Free hit rule kaise implement kiya hai?**
   No-ball par `state.freeHit = true`. Wide par `freeHit` barkarar rehta hai. Free hit par sirf `run_out` allowed hai (`allowedOnFreeHit = wType === 'run_out'`).
10. **Double scoring kaise prevent hota hai?**
    `evaluateWindow()` ek transaction mein `Prediction.updateOne({_id, status: 'pending'}, {$set: {status: 'scored', ...}})` karta hai. Agar `modifiedCount === 0`, to `$inc` stats/leaderboard skip ho jata hai.
11. **Prediction race condition (over start hone ke baad submit) kaise rokte ho?**
    `submitPrediction()` aur `commitBall()` dono same `PredictionWindow` document ko transaction mein modify karte hain. MongoDB write conflict ki wajah se ek transaction retry hota hai, aur tab tak `status` `'locked'` ho chuka hota hai -> `409 PREDICTION_LOCKED`.
12. **Same fan ek hi over mein 2 prediction kyun nahi kar sakta?**
    Compound unique index `{userId, matchId, cycle, innings, over}` on `Prediction`. Duplicate insert `11000` error deta hai aur transaction rollback karke `409 ALREADY_PREDICTED` return karta hai.
13. **`cycle` prediction index mein kyun hai?**
    Kyunki demo 5 overs ke baad loop karta hai. Bina `cycle` ke fan sirf pehle cycle ke over 1-5 hi predict kar pata.
14. **Incomplete over ka prediction kya hota hai?**
    Agar innings 6 legal balls se pehle khatam ho jaye (10 wickets ya target chase), window aur pending predictions `void` ho jate hain (0 points, stats mein count nahi).
15. **Badge 2 baar unlock kyun nahi hota?**
    `User.updateOne({_id, 'achievements.code': {$ne: code}}, {$push: ...})` inside `achievementService.js`.
16. **Admin role client spoof kar sakta hai?**
    Nahi. `signup` controller client ke kisi bhi `role` field ko ignore karke hamesha `role: 'fan'` save karta hai. `requireRole('admin')` DB se loaded `req.user.role` check karta hai.
17. **Chat rate limit multi-instance mein sahi kaam karega?**
    Haan. `chatRateLimit.js` in-memory map ki jagah MongoDB `RateLimit` document par atomic aggregation pipeline update (`5` hits per `10s`) use karta hai.
18. **Abusive message DB mein kyun nahi dikhta?**
    `chatController.js` ka strict order hai: `auth -> validate -> rateLimit -> moderateMessage -> createAndBroadcastMessage`. Reject hone par `422` throw hota hai.
19. **Agar Groq moderation down ho jaye to kya hoga?**
    Primary (`gpt-oss-safeguard-20b`) fail/timeout/429 hone par 1 baar fallback (`gpt-oss-20b`) try hota hai. Dono fail hon to **fail closed**: `503 MODERATION_UNAVAILABLE`, kuch store nahi hota. Live score unaffected rehta hai.
20. **Prompt injection chat ya `/ask` mein kaise rokhte ho?**
    User message delimiters (`<<<...>>>`) ke andar data ki tarah jata hai. `/ask` mein `keywordIntent` injection keywords ko `unsupported` banata hai, aur wording step sirf verified `facts` JSON + template dekhta hai.
21. **Hallucination defense ek line mein?**
    Model kabhi DB nahi dekhta aur kabhi math nahi karta; code facts calculate karta hai, model sirf wording karta hai, aur regex digit/name validator koi bhi naya number reject kar deta hai.
22. **Agar Groq band ho jaye to ball commentary ka kya hoga?**
    Ball commit aur broadcast ke andar koi AI call nahi hai. Commentary worker fail hone par deterministic `templates.js` line save karke `"Auto"` tag ke saath broadcast karta hai.
23. **AI quota kaise bachate ho?**
    3 tarike: (1) 6 balls ya 8s batching, (2) SHA-256 facts cache (`CommentaryCache`), (3) `AI_COMMENTARY_DAILY_CALL_CAP` aur room listener check.
24. **Redis Pub/Sub messages store karta hai?**
    Nahi. Redis Pub/Sub fire-and-forget hai. Source of truth MongoDB hai; lost message heartbeat (10s) ya gap detection (`seq > lastSent + 1`) se DB replay ke through repair hota hai.
25. **Publisher khud ko locally kyun deliver nahi karta?**
    Double delivery rokne ke liye. Jab Redis enabled hai, sab delivery subscription (`pmessage`) ke through hi hoti hai.
26. **Do instances run karein to simulator 2 baar ball nahi dalega?**
    Nahi. `SimulatorLease` (`_id: 'demo'`, 8s TTL) se sirf leader instance hi tick aur commentary worker chalata hai.
27. **100,000 concurrent fans par sabse pehla bottleneck kya hoga?**
    Single Node process ka WebSocket fan-out CPU/memory, reconnect storms par MongoDB replay queries, aur `PredictionWindow.entries` hot document write conflict.
28. **`gpt-oss` models mein kaunsa parameter zaroori hai?**
    `reasoning_effort: 'low'` aur adequate `max_completion_tokens` (kyunki reasoning tokens budget mein count hote hain). Hum sirf `message.content` read karte hain.
29. **Ball history API kaise paginated hai?**
    Forward replay: `GET /api/matches/:id/balls?since=<seq>&limit=<1..1000>`. Older feed: `GET /api/matches/:id/balls/before?seq=<seq>&limit=<1..60>`.
30. **Client scoreboard khud calculate karta hai?**
    Nahi. Client sirf latest ball ke `scoreAfter` object ko display karta hai (`ScoreHeader.jsx`).

---

## 5. Honest Limitations & Measured Proof

### Measured results (actual runs on 24 Dec 2026)
- **Automated suite (`npm --prefix server test`):** `39` tests across `8` suites — `39` passed, `0` failed (`12.46s`). Real MongoDB Atlas + real WebSockets; only the Groq network call was mocked in `chat.test.js` and `ai.test.js`.
- **WebSocket load test (`scripts/wsLoadTest.js`, 50 clients, 90 s):** `Seq range: 523 .. 558`, `Total gaps: 0`, `Total duplicates: 0`, `Latency p50: 187 ms`, `p95: 596 ms`, `p99: 759 ms`.
- **Two-instance Redis Pub/Sub + takeover (`ports 4010 & 4011`):** Both instances received identical `[565, 566, 567, 568, 569]`. After killing `test-a`, `test-b` continued delivering `[570, 571, 572, 573, 574]`.
- **No-Groq fallback (`NODE_ENV=production`, empty `GROQ_API_KEY`):** Ball broadcast succeeded (`seq 1`), commentary fell back to `source: "template"`, chat failed closed with `503`, `/ask` answered from computed stats.

### Honest limitations
- **Groq free-tier quota:** Rapid chat testing hit `openai/gpt-oss-safeguard-20b` 3 RPM (`429`) and `openai/gpt-oss-20b` hit 100 RPD during repeated tests (our fallback and template paths handled both cleanly). High-traffic evaluation needs a paid Groq tier.
- **Pub/Sub is non-persistent:** Redis Pub/Sub does not store messages; recovery always relies on MongoDB replay.
- **`localStorage` JWT:** Exposed if the site ever has an XSS vulnerability.
- **Short prediction window after early innings end:** Next innings over 1 window can stay open for only 1 tick.
- **Load test evidence:** Claims are strictly limited to what we measured (`50` local clients for `90s`), not 100k concurrent fans.
- **Render free tier:** Sleeps after 15 minutes of inactivity, stopping the simulator.

---

## 6. Ab tum apni words mein explain karke dekho

1. Replay-to-live handoff mein pehle `room.add()` aur baad mein DB query kyun karte hain?
2. `commitBall()` ke andar AI call kyun nahi rakhte?
3. Prediction scoring double points se kaise bachta hai?
