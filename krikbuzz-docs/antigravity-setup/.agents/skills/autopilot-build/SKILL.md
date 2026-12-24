---
name: autopilot-build
description: Use when the user says "autopilot" or "continue the build". Builds Krikbuzz Live phase by phase from docs/IMPLEMENTATION_ROADMAP.md with a verification gate after every phase, resuming from docs/PROGRESS.md.
---

# Autopilot build loop

State lives in `docs/PROGRESS.md`. If it does not exist, create it with every roadmap phase marked `todo`. A new chat must resume from this file, never from memory.

## Loop
1. Read `docs/PROGRESS.md`. Take the first phase that is not `passed`.
2. Read that phase in `docs/IMPLEMENTATION_ROADMAP.md` and every doc section it points to. Quote the section ids you are following.
3. Implement only that phase. No extra libraries or features beyond the docs.
4. Apply the `verify-before-done` skill. Run the real checkpoint tests.
5. Fail: fix the root cause (not the test), re-run. After 3 failed attempts stop and report.
6. Pass: set the phase to `passed` in `docs/PROGRESS.md` with the command and a 3 line output excerpt, then `git add -A && git commit -m "phase N: <name>"`.
7. Go to the next phase without asking, EXCEPT at the stop points below.

## Mandatory stop points (ask the user, then wait)
- Before Phase 0 finishes: user must fill `server/.env` (MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD).
- Before Phase 7 and 8: user must add `GROQ_API_KEY`. Before using any Groq model id, call `GET https://api.groq.com/openai/v1/models` and use only ids that it returns. If an id differs from the docs, report it and wait.
- After Phase 4: give deployment steps, wait for the user to deploy.
- Phase 10 (Redis) only after Phases 1 to 9 all `passed`, and the user gives `REDIS_URL`.
- Final: Phase 11 audit, then Phase 12 walkthrough.

## Hard rules
- Never write "done", "works" or "passed" without fresh command output in the same message.
- If the docs conflict with each other or with reality (for example an API changed), stop and report. Do not choose silently.
- Never edit a test just to make it pass. Never mock away the thing being tested (WebSocket replay, transactions, idempotent scoring must be tested for real).
- Do not install third-party skills, packages or scripts that the docs do not list.
