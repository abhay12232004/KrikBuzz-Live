# Tech Stack

## 1. Language rule
JavaScript only. Every source file is `.js` or `.jsx` (plus `.css`, `.html`, `.json`, `.md`, `.svg`). No `.ts`, `.tsx`, no `tsconfig`, no type syntax. Both packages use `"type": "module"`.

Use Node.js 24 LTS. Install the current stable release of each library at project start and commit `package-lock.json`.

## 2. Frontend (`client/`)
| Package | Use |
|---|---|
| react, react-dom, vite | UI and build |
| react-router-dom | Routes |
| tailwindcss, @tailwindcss/vite | Styling, tokens in `@theme` |
| axios | REST calls |
| lucide-react | The only icon set |
| framer-motion | Only the animations listed in UI_DESIGN_SYSTEM.md |
| @fontsource/barlow, @fontsource/barlow-condensed | Self-hosted fonts |

State: React Context plus `useReducer`. No Redux.

## 3. Backend (`server/`)
| Package | Use |
|---|---|
| express | REST API |
| ws | WebSocket server on the same HTTP server |
| mongoose | MongoDB models and transactions |
| jsonwebtoken, bcrypt | Auth |
| zod | Request validation (used from plain JavaScript) |
| groq-sdk | AI calls |
| ioredis | Redis Pub/Sub (G1) |
| cors, helmet | HTTP security |
| express-rate-limit | Login, signup and ask limits (chat limit is separate, see BACKEND_ARCHITECTURE.md) |
| dotenv | Local env |
| node:test, supertest | Tests |

## 4. Database
MongoDB Atlas (also for local development). Atlas clusters are replica sets, so multi-document transactions work.

Storage note: a non-stop demo writes about 34,500 balls per day. The free M0 tier holds 512 MB, so `Ball` has a TTL index of `BALL_RETENTION_DAYS=10`. Watch the Atlas storage graph.

## 5. AI
| Task | Env var | Default model |
|---|---|---|
| Commentary | `GROQ_COMMENTARY_MODEL` | `openai/gpt-oss-20b` |
| Ask the Match, innings summary | `GROQ_ANSWER_MODEL` | `openai/gpt-oss-120b` |
| Moderation | `GROQ_MODERATION_MODEL` | `openai/gpt-oss-safeguard-20b` |
| Moderation fallback | `GROQ_MODERATION_FALLBACK_MODEL` | `openai/gpt-oss-20b` |

Checked on 21 December 2026 against Groq's model page. The older Llama 3.x models are retired for free and developer accounts; do not use them. The safeguard model is listed as preview. Before starting, call `GET https://api.groq.com/openai/v1/models` with your key and confirm these ids.

**Rate limits are a real constraint.** Third-party reports from December 2026 disagree on the free plan (10 to 30 requests per minute, 100 to 1,000 per day per model). Check your own numbers in the Groq console. Either way, the free plan cannot keep AI commentary running all day. The design batches and caches calls and falls back to labelled template lines. For the evaluation period, the paid Developer plan is recommended; at batched usage with `gpt-oss-20b` the estimate is well under 1 USD per hour of match (check current pricing).

## 6. Deployment architecture
```
Browser ──HTTPS──> Vercel (static React build)      https://<your-domain>
   │
   ├──HTTPS /api──> Render web service (Express)    https://api.<your-domain>
   └──WSS   /ws ──>        same service (ws)
                              │            │            │
                        MongoDB Atlas    Groq      Redis Cloud (G1)
```
- Render's free web service sleeps after 15 minutes without an HTTP request or incoming WebSocket message, which stops the simulator. For submission week use a paid instance. A free fallback is an external uptime monitor calling `/api/health` every 10 minutes; it is less reliable.
- Two free services would share the 750 free hours per month, so demonstrate G1 with two local processes, or run a second deployed instance only for the demo window.

## 7. Environment variables
`server/.env.example`
```
NODE_ENV=development
PORT=4000
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=12h
CLIENT_ORIGINS=http://localhost:5173
ADMIN_EMAIL=
ADMIN_PASSWORD=
GROQ_API_KEY=
GROQ_COMMENTARY_MODEL=openai/gpt-oss-20b
GROQ_ANSWER_MODEL=openai/gpt-oss-120b
GROQ_MODERATION_MODEL=openai/gpt-oss-safeguard-20b
GROQ_MODERATION_FALLBACK_MODEL=openai/gpt-oss-20b
AI_COMMENTARY_ENABLED=true
AI_COMMENTARY_DAILY_CALL_CAP=800
SIMULATOR_ENABLED=true
SIM_INTERVAL_MS=2500
MATCH_OVERS=5
BALL_RETENTION_DAYS=10
REDIS_URL=
INSTANCE_ID=a
```
`client/.env.example`
```
VITE_API_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000
VITE_CONTACT_EMAIL=
```
Production: `VITE_API_URL=https://api.<your-domain>`, `VITE_WS_URL=wss://api.<your-domain>`, `CLIENT_ORIGINS=https://<your-domain>`. Empty `REDIS_URL` means single-instance mode. Never commit `.env`. The Groq key exists only on the server.
