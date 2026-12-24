---
name: phase-checkpoint
description: Use at the end of every roadmap phase of Krikbuzz Live to verify the phase checkpoint and report honestly before moving on.
---

# Phase checkpoint

1. Open `docs/IMPLEMENTATION_ROADMAP.md` and find the current phase and its "Done when" checkpoint.
2. Run the real test for it (unit test, curl, Postman steps or the WebSocket script). Do not simulate the result.
3. Report in this format:
   - Phase name
   - Test run (exact command)
   - Output (pasted)
   - Pass or fail
   - Files created or changed
   - Anything that differs from the docs
4. If it fails, fix it and re-run. Do not start the next phase.
5. Update `docs/PROGRESS.md`.
6. Give me the exact commands so I can run the same test myself.
