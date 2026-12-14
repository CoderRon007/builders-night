# Builders Night

Builders Night, powered by Coder: an open mic where developers demo what they're building. Attendees find a night (or enter the code from the screen), sign up to demo, follow the lineup live, and vote for the top demo. The host runs the queue from their phone, and a stage view goes on the projector.

It's an installable web app (PWA): add it to a phone home screen or install it from Chrome/Edge on a computer. Coder branded, light and dark mode.

## Screens

| Route | Who | What |
| --- | --- | --- |
| `/` | Everyone | Portal: live, upcoming and recent nights, plus "enter code" |
| `/e/CODE` | Attendees | Now demoing, up next, lineup, sign up / edit / withdraw, vote, results |
| `/e/CODE/stage` | Projector | Now demoing, up next, join QR; switches to voting and the winner reveal |
| `/admin` | Host only | Password login, create / delete nights |
| `/admin/e/CODE` | Host only | Next speaker, reorder, make up next, put on stage, edit, replace, remove / restore, add walk-ins, sign-ups / voting / reveal toggles, live tally |

Voting: one vote per device per night, changeable until the host reveals the winner. Only demos that have been shown can get votes, and you can't vote for your own. Tallies stay hidden from attendees until the reveal.

## Run locally

```bash
npm install
npm run dev            # http://localhost:3000, admin password "buildersnight"
npm run test:api       # end-to-end API check against the running server
```

Without `DATABASE_URL` it stores data in `.data/dev.json`. Set `DATABASE_URL` to use Postgres locally.

## Deploy (Vercel)

1. Import the repo into Vercel (framework preset: Vite; `vercel.json` already sets the build and SPA rewrites).
2. Storage tab: add **Neon Postgres** and connect it to the project (sets `DATABASE_URL` / `POSTGRES_URL`). Tables are created automatically on first request.
3. Settings > Environment Variables: add `ADMIN_PASSWORD` (12+ characters).
4. Redeploy.

The API lives in `api/` as Vercel Node functions (`_lib/` holds shared code). Clients poll every 2 to 2.5 seconds, so there's no websocket service to run.
