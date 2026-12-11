# Deploy Express API to Render (24/7)

## 1. Push the Express server to a Git repo
- Make sure `server.ts`, `package.json`, and `render.yaml` are committed.
- `server.ts` is the Express app entry point.

## 2. Create a Render account and connect the repo
- Go to Render and create a new **Web Service**.
- Connect the GitHub repo that contains this project.
- Render should detect `render.yaml` and offer to create the service from it.

## 3. Environment variables
Set these in the Render service **Environment** tab:
- `DATABASE_URL` — your Postgres connection string (Neon free tier works).
- `PORT` — Render sets a port automatically, but the app reads `process.env.PORT`. The `render.yaml` sets it to `10000`. If Render overrides it, that is fine as long as the value matches Render's assigned port.
- `NODE_ENV=production`

## 4. Start command
- The service uses `npm run api` (`tsx server.ts`).
- Build command is `npm install`.

## 5. Health check
- The health check path is `/api/inventory`.
- If that route is not public or causes issues, change it to `/` if you add a root route, or disable the health check.

## 6. Database
- The Express server connects to Postgres via `DATABASE_URL`.
- If you use Neon, copy the connection string from Neon into Render's `DATABASE_URL`.

## 7. Verify
- After deploy, check the service logs for:
  - `Jay Jalaram API running on http://localhost:<PORT>`
- Hit `/api/inventory` from the browser or curl to confirm 24/7 uptime.

## Notes
- Render's free tier may spin down after inactivity on some plans; if you need guaranteed uptime, check Render's current free/web tier terms.
- If you want the main Next.js frontend on the same repo, deploy that separately (Next.js on Vercel, or another Render web service).
