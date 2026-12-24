# Database Schema (MongoDB Atlas, Mongoose)

All schemas use `{ timestamps: true }` unless noted. `Match._id` is a String so `demo` is a real id.

## 1. Relationships
```
User 1─* Prediction *─1 PredictionWindow *─1 Match
User 1─* ChatMessage *─1 Match
User 1─* LeaderboardEntry *─1 Match
Match 1─* Ball
Match 1─* InningsSummary
```

## 2. Schemas
```js
const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
  stats: {
    totalPredictions: { type: Number, default: 0 },
    exactCorrect: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 }
  },
  achievements: [{ _id: false, code: String, unlockedAt: Date }]   // max 5
}, { timestamps: true });
// accuracy is computed: exactCorrect / totalPredictions * 100 (0 if none)

const inningsSchema = new Schema({
  number: Number,                      // 1 or 2
  battingTeam: String, bowlingTeam: String,  // 'MUM' | 'DEL'
  runs: { type: Number, default: 0 }, wickets: { type: Number, default: 0 },
  legalBalls: { type: Number, default: 0 }, target: Number,
  strikerId: String, nonStrikerId: String, bowlerId: String, previousBowlerId: String,
  nextBatterIndex: Number, freeHit: Boolean,
  batters: Schema.Types.Mixed,         // {playerId:{runs,balls,fours,sixes,out}}
  bowlers: Schema.Types.Mixed,         // {playerId:{legalBalls,runs,wickets}}
  completed: { type: Boolean, default: false }
}, { _id: false, minimize: false });

const matchSchema = new Schema({
  _id: String,
  title: String,
  teams: [{ _id: false, code: String, name: String }],
  oversPerInnings: Number,
  cycle: { type: Number, default: 1 },
  innings: inningsSchema,              // current innings only
  firstInningsRuns: Number,
  lastSeq: { type: Number, default: 0 },
  simulator: { status: { type: String, enum: ['running', 'stopped'], default: 'running' } }
}, { timestamps: true });
// after changing a Mixed field call match.markModified(path)

const ballSchema = new Schema({
  matchId: { type: String, required: true },
  seq: { type: Number, required: true },
  cycle: Number, innings: Number,
  over: Number,                        // 1-based
  label: String,                       // '0.1' .. '4.6'
  isLegal: Boolean, isFreeHit: Boolean,
  strikerId: String, strikerName: String,
  nonStrikerId: String, bowlerId: String, bowlerName: String,
  runs: { bat: Number, extras: Number, total: Number },
  extraType: { type: String, enum: ['wide', 'noball', 'bye', 'legbye', null], default: null },
  wicket: { type: new Schema({ type: { type: String }, playerOutId: String, playerOutName: String }, { _id: false }), default: null },
  scoreAfter: Schema.Types.Mixed,      // exact shape in API_DOCUMENTATION.md
  commentary: {
    status: { type: String, enum: ['pending', 'ready'], default: 'pending' },
    text: String,
    source: { type: String, enum: ['ai', 'cache', 'template'] },
    attempts: { type: Number, default: 0 }
  }
}, { timestamps: true });

const predictionWindowSchema = new Schema({
  matchId: String, cycle: Number, innings: Number, over: Number,
  status: { type: String, enum: ['open', 'locked', 'complete', 'evaluated', 'void'], default: 'open' },
  entries: { type: Number, default: 0 },
  runs: Number, bucket: String
}, { timestamps: true });

const predictionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  matchId: String, cycle: Number, innings: Number, over: Number,
  bucket: { type: String, enum: ['0-5', '6-10', '11+'], required: true },
  status: { type: String, enum: ['pending', 'scored', 'void'], default: 'pending' },
  points: { type: Number, default: 0 }, exact: { type: Boolean, default: false },
  scoredAt: Date
}, { timestamps: true });

const leaderboardEntrySchema = new Schema({
  matchId: String,
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: String,
  points: { type: Number, default: 0 }, exactCorrect: { type: Number, default: 0 },
  lastPointsAt: Date
});

const chatMessageSchema = new Schema({
  matchId: String,
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: String,
  text: { type: String, maxlength: 280 }
}, { timestamps: true });

const inningsSummarySchema = new Schema({
  matchId: String, cycle: Number, innings: Number,
  highlights: { type: [String], validate: v => v.length === 3 },
  source: { type: String, enum: ['ai', 'template'] }
}, { timestamps: true });

// support collections
const commentaryCacheSchema = new Schema({ _id: String, text: String }, { timestamps: true }); // _id = sha256(facts)
const rateLimitSchema = new Schema({ _id: String, hits: [Date], allowed: Boolean, updatedAt: Date });
const wsTicketSchema = new Schema({ _id: String, userId: Schema.Types.ObjectId, expiresAt: Date }); // _id = sha256(ticket)
const simulatorLeaseSchema = new Schema({ _id: String, owner: String, expiresAt: Date });
const aiUsageSchema = new Schema({ _id: String, calls: { type: Number, default: 0 } });          // _id = 'YYYY-MM-DD:task'
```
Achievement definitions live in `config/achievements.js`; unlocked ones are embedded in `User` (bounded at 5).

## 3. Indexes and query patterns
| Collection | Index | Serves |
|---|---|---|
| User | `{email:1}` unique | login, duplicate signup |
| Ball | `{matchId:1, seq:1}` unique | replay, history, ordering |
| Ball | `{matchId:1, cycle:1, innings:1, over:1}` | stats and over totals |
| Ball | `{'commentary.status':1, createdAt:1}` | worker backlog |
| Ball | `{createdAt:1}` TTL `BALL_RETENTION_DAYS` | storage limit |
| Prediction | `{userId:1, matchId:1, cycle:1, innings:1, over:1}` unique | one per fan per over |
| Prediction | `{matchId:1, cycle:1, innings:1, over:1, status:1}` | evaluation |
| Prediction | `{userId:1, createdAt:-1}` | profile history |
| PredictionWindow | `{matchId:1, cycle:1, innings:1, over:1}` unique | lock and open |
| PredictionWindow | `{status:1}` | recovery |
| LeaderboardEntry | `{matchId:1, userId:1}` unique | upsert |
| LeaderboardEntry | `{matchId:1, points:-1, exactCorrect:-1, lastPointsAt:1}` | ranking |
| ChatMessage | `{matchId:1, createdAt:-1}` | history |
| InningsSummary | `{matchId:1, cycle:1, innings:1}` unique | one summary |
| RateLimit | `{updatedAt:1}` TTL 60 s | cleanup |
| WsTicket | `{expiresAt:1}` TTL 0 | cleanup (also check expiry in code) |

**Why `cycle` is in the prediction index.** The requirement says one prediction per fan per innings and over. The demo loops, so innings 1 over 1 happens again every few minutes. Without `cycle`, every fan would be blocked after the first loop. Within one match cycle the rule is exactly the required one.

## 4. Consistency and idempotency
| Risk | Protection |
|---|---|
| Two writers give the same `seq` | Transaction, `lastSeq` filter, unique index |
| Ball saved but score not updated | Same transaction |
| Prediction after over start | Window document conflict (BACKEND_ARCHITECTURE.md section 9) |
| Points added twice | `pending` filter inside the same transaction as `$inc` |
| Badge twice | `$ne` filter on `achievements.code` |
| Crash before evaluation | Window stays `complete`; recovery job |

## 5. Growth
No unbounded arrays. Balls are paged by `seq`. Chat history returns the latest 50. `entries` on a window is a hot document at very large scale; see REALTIME_ARCHITECTURE.md section 9.
