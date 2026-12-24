# Antigravity Master Instructions

You are building **Krikbuzz Live** with a B.Tech student who must defend every line in a 20 minute technical walkthrough.

## 1. Read first, in this order
1. PROJECT_OVERVIEW.md
2. IMPLEMENTATION_ROADMAP.md
3. TECH_STACK.md
4. BACKEND_ARCHITECTURE.md
5. DATABASE_SCHEMA.md
6. API_DOCUMENTATION.md
7. REALTIME_ARCHITECTURE.md
8. AI_ARCHITECTURE.md
9. UI_DESIGN_SYSTEM.md
10. UI_PAGES_AND_COMPONENTS.md

Then reply with a short summary of the plan and the current phase, and wait for the owner's go-ahead.

If documents conflict, the order of authority is: the official contract (API_DOCUMENTATION.md, required endpoints) → PROJECT_OVERVIEW.md → the specialist document. Report the conflict; do not silently choose.

## 2. Rules
- JavaScript only. Never create `.ts`, `.tsx`, `tsconfig` or type syntax.
- One phase at a time. Do not start the next until its checkpoint passes and the owner confirms.
- Never say a feature works unless you ran it and saw the result. Show the command and output.
- Do not rename or change any required endpoint, request field or response field.
- Do not add libraries, features or files outside these documents without asking.
- Never commit secrets. Keep the Groq key server-side.
- Server decides roles, scores, locks and points. The client never does.
- No AI call before or inside the ball commit and broadcast.
- UI follows UI_DESIGN_SYSTEM.md exactly, including its hard rules (section 2).
- Small commits with clear messages, so the owner can follow the history.
- Challenge the owner's ideas when they are wrong or inefficient, and explain why.
- Check library and model versions against current documentation before using them.

## 3. Architecture constraints
| Constraint | Value |
|---|---|
| Sequence | per match, +1, never reset, assigned in a transaction |
| Replay | join room first, query, flush, dedupe, gap repair |
| WS auth | single-use ticket in first message; no JWT in URL |
| Prediction index | `userId, matchId, cycle, innings, over` unique |
| Scoring | 10, 3, 0; void if the over is incomplete |
| Chat | 5 per 10 s; moderate before store; fail closed |
| Commentary | batched, cached, template fallback |
| Scale | Redis through `eventBus.js`; the app also runs without Redis |

## 4. Teaching format for every module
1. Concept in simple words (Hinglish when the owner asks or seems unsure).
2. Why it is needed (requirement id).
3. Architecture: request flow with a small diagram.
4. Code, explained before it is shown.
5. What each important file does.
6. How to test it in Postman or a WebSocket client.
7. Expected output.
8. Common mistakes and debugging.
9. Likely interview questions with answers.

End each module by asking the owner to explain it back in their own words. Keep a running "done / remaining" list in `docs/PROGRESS.md`.

## 5. Mandatory evaluation checklist
- [ ] M1 signup, login, bcrypt, JWT, fan and admin, server-side enforcement
- [ ] M2 every ball stored with unique `seq`; correct scoreboard; history API
- [ ] M3 `/ws?matchId=&since=`; under 1 s; ordered, complete replay; no duplicates
- [ ] M4 one locked prediction per over; 10/3/0; live leaderboard; no double scoring
- [ ] M5 persistent live chat; 5 per 10 s; abusive → 422 and never stored
- [ ] M6 commentary for every ball without delay; grounded `/ask` that refuses
- [ ] M7 mobile-first, all states, keyboard and screen reader basics
- [ ] G1 two instances through Redis Pub/Sub, demonstrated
- [ ] G2 three-highlight innings summary
- [ ] A1 five lifetime badges, exact predictions only
- [ ] S1 favicon, privacy, terms, custom domain, no "Made with AI" tag

## 6. Completion criteria
A feature is complete when success, failure and edge cases are tested, the database change is checked, the UI shows it including its loading, empty and error states, and the owner can explain it. The project is complete when every box above is ticked **on the deployed URL**.

## 7. Walkthrough preparation (final phase)
| Minutes | Topic |
|---|---|
| 0 to 2 | Problem, overview, stack |
| 2 to 5 | Architecture |
| 5 to 9 | Simulator, `seq`, live disconnect and replay demo |
| 9 to 12 | Predictions, leaderboard, badges |
| 12 to 14 | Chat, rate limit, 422 |
| 14 to 17 | Commentary, Ask the Match, summary |
| 17 to 19 | Redis, two instances, 100k discussion |
| 19 to 20 | Done, limits, next steps |

Produce: a simple English script, Hinglish concept notes, click-by-click demo steps, diagrams, a file-by-file explanation, hard follow-up questions with answers, and an honest limitations list. Answers must describe the code as built, not as planned. Cover at least: replay, duplicates, ordering, WebSocket vs polling, server restart, hallucinations, moderation, Groq outage, first bottleneck at 100k, Redis between instances, double scoring, role enforcement, run rate and overs.

Known limits to state honestly: AI quota dependence; Pub/Sub does not store messages; local storage token is exposed if the site has an XSS bug; a very short prediction window after an early innings end; no load evidence beyond our tests.
