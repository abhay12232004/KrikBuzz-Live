# Cross-check report (22 December 2026)

## Checked and consistent
- Required endpoints: all 11 appear in API_DOCUMENTATION.md with unchanged names, bodies and responses; other files use the same routes.
- M1 to M7, G1, G2, A1 and S1 appear in PROJECT_OVERVIEW.md, the test matrix and the master checklist.
- Same constants everywhere: buckets, 10/3/0, 5 messages per 10 s, 280 and 200 character limits, 2.5 s ball interval, 5-over innings.
- Colour tokens identical in the CSS block and the tables; all text pairings meet WCAG AA (calculated).
- No TypeScript files, no purple, no em dashes in the documents.

## Issues found and resolved
1. Prediction submit steps in BACKEND_ARCHITECTURE.md section 9 were ambiguous; rewritten.
2. Reference mockups contained errors (run rate arithmetic, ball label 11.0, duplicate rank 1, "predictions left in this match"); fixes listed in UI_DESIGN_SYSTEM.md section 10.
3. The prediction unique index needed `cycle` because the demo loops; explained in DATABASE_SCHEMA.md.

## Deliberate departures from your references (please confirm)
- Fictional teams and players instead of India v Australia and real names.
- Colour scheme changed to crimson, navy and yellow as you asked; no purple prediction card.
- Dropped from mockups: Google/GitHub login, forgot password, light theme, season leaderboard, "1.2k online", Match Insight bar, Users and Analytics admin pages, upcoming fixtures, flags and stadium photos.

## Open risks you must decide
1. **Groq free plan limits** are reported inconsistently (10 to 30 requests/min). Commentary will fall back to "Auto" lines when quota runs out. A paid key is advised for evaluation.
2. **Render free tier sleeps** and stops the simulator; use a paid instance for submission week.
3. **Three days is tight** for this scope; the roadmap has a cut order.
4. Safeguard moderation model is preview and may change; verify with the models API.
5. Needed from you: Atlas URI, Groq key, admin credentials, contact email, domain.
