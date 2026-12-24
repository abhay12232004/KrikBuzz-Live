# AI Architecture

## 1. Principles
1. Code computes facts; the model only words them.
2. No AI call sits on the ball path.
3. Every feature works (with plainer text) when Groq fails.
4. All calls go through `ai/groqClient.js`: timeout with `AbortController`, `maxRetries: 0`, logging, and a daily call counter in `AiUsage`.
5. For `gpt-oss` models set `reasoning_effort: 'low'` and leave enough `max_completion_tokens` (reasoning counts). Never read the reasoning field as output.

## 2. Ball commentary (M6.1, M6.2)
```
commit ball → broadcast ball (commentary pending) → queue
queue → worker (leader only) → cache? → Groq batch → validate → save → broadcast `commentary`
                                             └─ failed / over budget / too late → template
```
- **Queue:** in memory, backed by `Ball.commentary.status`. At boot and every 30 s, pending balls are re-queued; pending balls older than 30 s get a template. So every ball ends `ready`.
- **Batching:** send when 6 balls wait or the oldest waited 8 s. At 2.5 s per ball this is about 4 to 8 calls per minute instead of 24.
- **Cache:** key is sha256 of the facts below. Same facts give the same line (`source: cache`).
- **Budget:** stop calling when `AI_COMMENTARY_DAILY_CALL_CAP` is reached or after a 429 (wait for `retry-after`). Call Groq only while at least one socket is connected on any instance heartbeat, so an empty night does not use the quota; those balls get templates. Simple rule for implementation: the leader checks its own room size, or `REDIS_URL` set.
- **Facts sent per ball:** `{ref: seq, batter, bowler, batRuns, extraType, extraRuns, wicketType, playerOut, freeHit}`.

System prompt:
```
You write one line of cricket commentary for each delivery in the input JSON.
Use only the fields given. Do not describe shot direction, field positions, ball speed,
crowd, weather, or the score. Do not add names or numbers that are not in the input.
Each line: at most 18 words, plain English, no emoji, no dashes as punctuation.
Return JSON {"lines":[{"ref":<number>,"text":<string>}]}.
```
`response_format: { type: 'json_object' }`, temperature 0.6.

Validation per line: ref exists; 1 to 160 characters; every digit appears in that ball's facts; no player name other than those supplied; no emoji; "four", "six", "wicket", "out" only when the facts agree. Failure means template.

Templates (`templates.js`), example: four → "{batter} finds the boundary off {bowler}. Four runs." At least 3 per outcome, chosen by `seq % n`, shown with the "Auto" tag.

**Honest limit:** on the Groq free plan the daily quota runs out quickly and new combinations then show "Auto" lines. For the evaluation window use a paid key and confirm that "AI" lines appear.

## 3. Ask the Match (M6.3 to M6.5)
```
question → intent (keywords, else model picks from a fixed list) → statsService query → template answer
        → optional model rewording → number check → { answer }
```
Scope: the current cycle of the match.

| Intent | Computed from |
|---|---|
| `score` | Match innings |
| `run_rate` | runs * 6 / legalBalls |
| `required` | target, runs, balls left (innings 2) |
| `top_scorer` | sum `runs.bat` by striker |
| `batter_stats` (name) | runs, balls (no wides), fours, sixes |
| `top_wicket_taker` | wickets by bowler, run outs excluded |
| `bowler_stats` (name) | legal balls, runs (bat + wide + no-ball), wickets |
| `boundaries` | count of bat runs 4 and 6 |
| `last_over` | balls of the last complete over |
| `fall_of_wickets` | wicket balls with score |
| `extras` | sum of extras by type |
| `unsupported` | fixed refusal |

Classifier prompt returns only `{"intent": "...", "playerName": null}`. An intent outside the list, a name not in the two squads, predictions of the future, opinions, other matches, or instructions such as "ignore your rules" become `unsupported`. Ties are reported as ties. No data yet: "No balls have been bowled in this innings yet."

Rewording prompt receives only the computed fact object and the template sentence. Accept the reply only if every number in it is in the facts and every player name is in the facts; otherwise return the template. The user's question is never used as an instruction to the wording step.

Hallucination defence in one line for the walkthrough: the model never sees the database and never calculates; it chooses a label and rephrases verified facts, and a check rejects anything new.

## 4. Chat moderation (M5.5 to M5.7)
This is a synchronous step inside the chat request: the message must be judged before storage. It is `async/await`, so Node keeps serving balls while waiting.

1. Local blocklist (normalised: lowercase, strip repeats and common letter swaps; English and Hinglish terms, matched on whole words). Hit → 422 with no API call.
2. Groq moderation model with a policy prompt, 2500 ms timeout. Output `{"abusive": true|false, "category": "..."}`.
3. On error, timeout, 429 or unreadable output, try the fallback model once with a 2000 ms timeout.
4. Both fail → **503 `MODERATION_UNAVAILABLE`, nothing stored** (fail closed). Live feed, predictions and reading chat are unaffected.

Policy: reject insults or harassment aimed at people, hate against a group, threats, sexual content, slurs in English, Hindi or Hinglish. Allow ordinary cricket criticism ("poor shot", "bowl him out"). The message is passed as data inside delimiters; instructions within it are ignored.

Note: the free plan limit for the safeguard model is very low (a few requests per minute), so the fallback will be used often. Test a list of 20 allowed and 20 abusive messages.

## 5. Innings summary (G2)
Trigger after the innings-ending commit, asynchronously. Code computes three candidates:
1. Top scorer (runs, balls).
2. Best bowling (most wickets, then fewest runs).
3. Turning point: the over with the highest `runs + 10 * wickets`.

If no wicket fell, candidate 2 is the most economical bowler. The model rewrites the three facts into JSON `{"highlights":[a,b,c]}`. Require exactly 3 non-empty strings that pass the number and name check; else use 3 template sentences. Upsert on `{matchId, cycle, innings}` so retries make one summary. Publish `innings_summary`.

## 6. Failure table
| Failure | Commentary | Ask | Chat | Summary |
|---|---|---|---|---|
| Timeout or 5xx | template | template | fallback then 503 | template |
| 429 | pause until retry-after, templates | template | fallback then 503 | template |
| Bad output | template | template | fallback then 503 | template |
| No API key | template | keyword intents + templates | blocklist only when `NODE_ENV !== 'production'`, else 503 | template |
