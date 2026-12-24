---
name: verify-before-done
description: Use before saying any task, phase or fix is finished. Forces fresh test evidence and an honest pass/fail report.
---

# Verify before done

Iron law: no completion claim without fresh verification evidence in the same message.

1. List the exact claims you are about to make (for example "predictions lock when the over starts").
2. For each claim run a command that can fail: unit test, curl, `scripts/wsLoadTest.js`, a database query, or a headless browser check. Show the command and raw output.
3. Also run the full `npm test` for the server. A new phase must not break an old one.
4. Check at least one failure path per feature (bad input, unauthorized, timeout).
5. Grep for forbidden things: `.ts` files, `console.log` of tokens or passwords, hard-coded secrets, purple colours, emoji in client source.
6. Report a table: claim | evidence | pass or fail. Mark anything not run as `UNTESTED`, never as pass.
7. If something is `UNTESTED` or failed, the phase is not done.
