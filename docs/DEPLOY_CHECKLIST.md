# Krikbuzz Live — Deployment Checklist (Render + Vercel)

> Preparation only. Do not commit secrets or `.env` files.

## 1. Pre-deploy Security & Config Audit

- `NODE_ENV=production` enabled on Render
- `CORS` restricted to `CLIENT_ORIGINS` (`server/src/app.js` + `server/src/websocket/hub.js`)
- `app.set('trust proxy', 1)` enabled (`server/src/app.js`)
- `helmet()` enabled (`server/src/app.js`)
- Rate limits enabled (`authLimiter` 10/min/IP, `askLimiter` 10/min/IP, `chatRateLimit` 5/10s/user atomic DB pipeline)
- WebSocket `Origin` check active (`server/src/websocket/hub.js`)
- SPA rewrite configured (`client/vercel.json`)
- Health check endpoint: `GET /api/health` -> `200 { "status": "ok" }` (no DB call)
- `server/.env` and `client/.env` ignored by `.gitignore`
- No tokens, passwords, or API keys logged anywhere in `server/src` or `client/src`

## 2. Backend Deployment (Render Web Service)

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node 24 LTS |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

### Required Render Environment Variable Names (no values)

- `NODE_ENV` (set to `production`)
- `PORT` (Render sets automatically, default `4000`)
- `MONGODB_URI`
- `JWT_SECRET` (long random hex string; rotate before final submission)
- `JWT_EXPIRES_IN` (e.g. `12h`)
- `CLIENT_ORIGINS` (exact Vercel origin, e.g. `https://<your-domain>`)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `GROQ_API_KEY`
- `GROQ_COMMENTARY_MODEL` (`openai/gpt-oss-20b`)
- `GROQ_ANSWER_MODEL` (`openai/gpt-oss-120b`)
- `GROQ_MODERATION_MODEL` (`openai/gpt-oss-safeguard-20b`)
- `GROQ_MODERATION_FALLBACK_MODEL` (`openai/gpt-oss-20b`)
- `AI_COMMENTARY_ENABLED` (`true`)
- `AI_COMMENTARY_DAILY_CALL_CAP` (`800`)
- `SIMULATOR_ENABLED` (`true`)
- `SIM_INTERVAL_MS` (`2500`)
- `MATCH_OVERS` (`5`)
- `BALL_RETENTION_DAYS` (`10`)
- `REDIS_URL` (optional; enables G1 Redis Pub/Sub)
- `INSTANCE_ID` (`a`)

After first deploy, run once in Render Shell:

```bash
npm run seed
```

## 3. Frontend Deployment (Vercel)

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework Preset | `Vite` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

### Required Vercel Environment Variable Names (no values)

- `VITE_API_URL` (`https://api.<your-domain>` or Render service URL)
- `VITE_WS_URL` (`wss://api.<your-domain>` or `wss://<render-host>`)
- `VITE_CONTACT_EMAIL` (shown on `/privacy` and `/terms`)

## 4. Custom Domain & Post-Deploy Verification

1. Point root/`www` domain to Vercel and `api.` subdomain to Render.
2. Update `CLIENT_ORIGINS` on Render and `VITE_API_URL` / `VITE_WS_URL` on Vercel, then redeploy.
3. Verify on live URL:
   - `GET https://api.<your-domain>/api/health` -> `{"status":"ok"}`
   - Signup, login, live score, disconnect/replay on mobile data
   - Prediction submit, lock, evaluation, leaderboard update
   - Chat send, abusive `422`, rate limit `429`
   - Ask the Match grounded answer & refusal
   - Admin dashboard (`Stop`, `Start`, `Bowl one ball`, `New cycle`)
   - Favicon, `/privacy`, `/terms`, per-route titles, no "Made with AI" tag
   - Run `node server/scripts/wsLoadTest.js --url wss://api.<your-domain>/ws?matchId=demo --clients 50 --duration 90`
