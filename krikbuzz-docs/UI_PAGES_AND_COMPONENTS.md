# Pages and Components

Colours, sizes and component styles: UI_DESIGN_SYSTEM.md. Data shapes: API_DOCUMENTATION.md.

## 1. Routes
| Route | Page file | Access |
|---|---|---|
| `/` | `HomePage.jsx` | Public |
| `/match/:id` | `MatchPage.jsx` | Public (actions need login) |
| `/leaderboard` | `LeaderboardPage.jsx` (match `demo`) | Public |
| `/login`, `/signup` | `LoginPage.jsx`, `SignupPage.jsx` | Guests |
| `/profile` | `ProfilePage.jsx` | Login |
| `/achievements` | `AchievementsPage.jsx` | Login |
| `/admin` | `AdminPage.jsx` | Admin (server also enforces) |
| `/privacy`, `/terms` | `PrivacyPage.jsx`, `TermsPage.jsx` | Public |
| `*` | `NotFoundPage.jsx` | Public |

Ask the Match is a section of the match page, not a separate page. Add `client/vercel.json` rewrite of all paths to `/index.html`.

## 2. Component tree
```
App
├─ AuthProvider, ToastProvider
├─ AppShell
│  ├─ SkipLink ("Skip to content")
│  ├─ Navbar (top, 768+)
│  ├─ <main id="main"> route page </main>
│  ├─ Footer (Privacy, Terms)
│  └─ BottomNav (below 768)
```

## 3. Navbar
Desktop (64px): logo left; links Home, Live match, Leaderboard, Achievements; right side: Admin link (admins), user menu (Profile, Log out) or "Log in" button. Active link has a 3px yellow underline and `aria-current="page"`. A top bar replaces the reference sidebar so the match grid gets the full width.
Mobile: 56px top bar with logo and account button; bottom nav with Home, Match, Table, Badges.

## 4. Home
1. H1 "Follow every ball, call every over". Text: "A simulated cricket match with live score, over predictions and fan chat." Primary button "Open live match".
2. Match list from `GET /api/matches`: card with tag LIVE, "Simulated match", team names, score, overs. Only real records; no invented fixtures.
3. Three short rows explaining scoring: exact 10, near 3, miss 0.

States: 2 skeleton cards; empty "No matches yet."; error "Could not load matches." with Retry. If loading passes 5 s: "The server is waking up. This can take a minute."

## 5. Match page
Desktop (1024+):
```
┌──────────────────────── ScoreHeader (12 col) ────────────────────────┐
│ team A score          over, run rate, target          team B          │
│ striker, non-striker, bowler                                          │
├──────────────────── RecentBalls (last 12) ───────────────────────────┤
├──────────── LiveFeed (8 col) ─────────────┬─ PredictionPanel (4) ────┤
│                                           ├─ MiniLeaderboard ────────┤
├──── AskTheMatch (4) ──┬─ InningsSummary(4)├─ FanChat (fixed 420px) ──┤
└───────────────────────┴───────────────────┴──────────────────────────┘
```
If no summary exists yet, AskTheMatch spans 8 columns.

Tablet: header, strip, then feed + ask (3fr) beside prediction, leaderboard, chat (2fr).

Mobile: sticky CompactScore (team, runs/wickets, overs, connection), strip, then tabs **Feed, Predict, Chat, Ask, Table**. The summary card sits at the top of Feed. A new prediction window shows a dot on the Predict tab. Inactive tabs stay mounted so no data is lost.

### 5.1 ScoreHeader
Fields: both team names, batting side marked "Batting", `runs/wickets`, overs string, legal balls, CRR, innings number, target and "need X from Y balls" in innings 2, striker with `runs (balls)`, non-striker, bowler `overs-runs-wickets`, LIVE tag, "Simulated match" tag. All values come from `scoreAfter` of the latest ball. The client never calculates score. Flat surface with a thin crimson top border and faint pitch lines; no photo, no flags.
Screen readers: one hidden `aria-live="polite"` region announces wickets, fours, sixes and the end of each over only.

### 5.2 ConnectionStatus
| State | UI |
|---|---|
| connecting | "Connecting" grey dot |
| live | "Live" success dot |
| reconnecting | yellow banner "Connection lost. Reconnecting in 4s" with "Retry now" |
| offline | banner "You are offline. The score will catch up when you reconnect." |
| replaying | "Catching up 12 balls" until `replay_end` |
Score stays visible but is labelled "Last updated 14:05:09" when not live.

### 5.3 LiveFeed
Newest first. Row: ball label (`3.4`), chip, fact line ("Arjun Rao to Kabir Sen, FOUR"), commentary line, time. Commentary states: pending "Writing commentary" in text-3; ready text with tag "AI" (source `ai` or `cache`) or "Auto" (source `template`). Over boundary row: "End of over 3: 9 runs, 34/1". "Show older balls" loads the previous page. Show at most 120 rows in the DOM. Empty: "Waiting for the first ball."

### 5.4 PredictionPanel
Title "Predict over N" plus innings. Question "How many runs will this over produce?" Three radio buttons; button "Lock in 6-10". Help text "Closes when the over starts. Exact 10 points, near 3."
| State | UI |
|---|---|
| guest | Choices disabled, "Log in to predict" |
| open | Selectable |
| submitting | Button spinner |
| submitted | "Your pick: 6-10. Result after the over." No edit |
| locked (409) | "Over N has started. Predict over N+1." |
| result | "Over N scored 9. Exact, +10 points." (near +3, miss 0, or "Void: innings ended early") |
Also show "Now playing: over N-1, your pick: ..." when one is pending.

### 5.5 MiniLeaderboard and Leaderboard page
Mini: top 5 plus own row if outside. Page: top 50 as a table (rank, fan, exact, points); top 3 rows get a yellow rank box; own row has a crimson left bar. Scrolls inside the card, not the page. Empty: "No points yet. Predict the next over." Updates on the `leaderboard` event.

### 5.6 FanChat
`role="log"` list, newest at bottom; auto-scroll only if already at bottom, else button "New messages". Each message: initial square, name, time, text. Input with label, 280 character counter, Send button. Guest: "Log in to join the chat". Errors keep the typed text: 422 "Message blocked by moderation.", 429 "Slow down. Try again in 6 s.", 503 "Chat check is unavailable. Try again shortly." Empty: "No messages yet." No emoji picker.

### 5.7 AskTheMatch
Labelled input (200 characters), "Ask" button, suggestion buttons "Who is the top scorer?", "What is the run rate?", "Who took the most wickets?". Answer box with text "From stored match data". Keep last 5 Q and A in memory. States: thinking, error with retry, refusal shown as a normal answer.

### 5.8 InningsSummary (G2)
Title "Innings N summary", exactly three numbered highlights, tag "AI" or "Auto". Appears on `innings_summary` and from `GET .../summaries`.

## 6. Login and signup
Two columns on desktop: left navy panel with logo and three plain feature lines, right form. Mobile: form only. Signup: name, email, password (min 8), show/hide button. Login: email, password. Signup footer: "By creating an account you accept the Terms and Privacy Policy." Field errors are linked with `aria-describedby`; a form error uses `role="alert"`. After success return to the previous page.

## 7. Profile
Initial square, name, highest unlocked title (or "New predictor"), four stats (total, exact, accuracy %, points), next achievement with progress bar (`role="progressbar"`, "7 of 20 exact predictions"), last 10 prediction results. Empty: "Make your first prediction." with link to the match.

## 8. Achievements
Stats row, next achievement card, then five badge rows: badge, title, requirement, "Unlocked on 21 Dec 2026" or progress `n / threshold`. Unlock event shows a toast on any page: "Badge unlocked: Prediction King".

## 9. Admin dashboard
Tag "Match: demo". Buttons Start, Stop, Bowl one ball, New cycle (confirm dialog: "Pending predictions will be void."). Live values: status, cycle, innings, score, overs, last `seq`, connected sockets on this instance, commentary queue length, AI calls today, Redis on/off. All from `GET /api/matches/:id/admin-status`. No fake charts.

## 10. Privacy Policy page (exact content)
- **What we store:** name, email, password hash, predictions, points, badges, chat messages.
- **Why:** to sign you in, run the game and show the leaderboard.
- **Who processes it:** MongoDB Atlas (storage), Render (server), Vercel (website), Groq (chat messages and questions are sent for moderation and answers), Redis provider when enabled.
- **What others see:** your name, chat messages and points.
- **Browser storage:** your sign-in token is kept in local storage until you log out or it expires. No advertising or tracking cookies.
- **Deletion:** email `VITE_CONTACT_EMAIL` to delete your account and data.
- Last updated date.

## 11. Terms page (exact content)
- This is a hackathon demonstration with a simulated match and fictional teams and players.
- Points and badges have no money value. This is not betting.
- No abusive, hateful or unlawful messages; accounts may be removed.
- AI commentary and answers can be wrong.
- The service is provided as is and may be reset or stopped at any time.
- Contact: `VITE_CONTACT_EMAIL`.

## 12. Client file map
```
client/src/
  components/ layout/ score/ feed/ prediction/ leaderboard/ chat/ ask/ achievements/ ui/
  pages/      (files in section 1)
  hooks/      useMatchSocket.js, useMatch.js, useAuth.js
  services/   api.js (axios), matchService.js, authService.js
  context/    AuthContext.jsx, ToastContext.jsx
  utils/      mergeBalls.js, format.js, constants.js
  App.jsx  main.jsx  index.css
```
`ui/` holds Button, Input, Card, Tag, Tabs, Skeleton, EmptyState, ErrorState, Dialog (native `<dialog>`), ProgressBar.

## 13. Accessibility checklist
Semantic landmarks, one H1 per page, every control reachable by Tab, tabs follow the arrow-key pattern, buckets are a `fieldset` with a `legend`, visible focus, labels on all inputs, status not by colour alone, reduced motion honoured. Test at 320, 390, 768 and 1280 px.
