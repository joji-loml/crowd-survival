# Crowd Survival: The Way Home

A browser game about crowd safety, inspired by real crowd disasters such as Itaewon (2022).
Find the safest route home through three rounds (train station, concert exit, New Year's Eve night), 30 seconds each.
Rushing makes you fall ("faster is slower"), crowds surge, and time pressure builds.

Pure static site: **no build step, no dependencies.** Installable as a PWA.

## Files
- `index.html` the whole game (HTML + CSS + JS)
- `manifest.webmanifest`, `icon.svg`, `sw.js` PWA install and offline support
- `vercel.json` optional Vercel config
- `api/scores.js` serverless function for the global leaderboard (Upstash Redis)

## Run locally
```bash
npx serve .          # or: python3 -m http.server 8080
```
Open the printed URL. (Open it over http, not by double-clicking the file, if you want the service worker.)

## Deploy on GitHub + Vercel
1. Create a new GitHub repo, then:
   ```bash
   git init && git add . && git commit -m "Crowd Survival"
   git branch -M main
   git remote add origin https://github.com/<you>/crowd-survival.git
   git push -u origin main
   ```
2. Go to vercel.com, then **Add New, Project**, import the repo.
3. Framework Preset: **Other**. Leave Build Command and Output Directory empty. Click **Deploy**.

Or from a terminal: `npx vercel --prod`.

## Deploy on GitHub Pages instead
Repo **Settings, Pages**, Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.

## Notes
- Without the backend below, leaderboards are local only (`localStorage`, key `csg1`). With it, every result screen also shows a global top 10.
- Controls: drag on screen (farther = faster), or arrows/WASD (hold Shift to run).

## Global leaderboard setup (Vercel + Upstash Redis, ~5 minutes)
1. In your Vercel project open **Storage** (or the Marketplace), create an **Upstash for Redis** database (free plan is enough) and **connect it to this project**. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
2. In **Settings, Environment Variables** add:
   - `SCORE_SECRET`: any long random string (signs run tokens so scores need a real round-trip).
   - `ADMIN_KEY` (optional): lets you moderate nicknames.
3. Redeploy (push to GitHub, or Deployments, Redeploy). The game detects `/api/scores` automatically and shows the nickname box and global boards.

**Anti-cheat built in:** score caps per board, minimum play time per round (7 s), single-use signed tokens, rate limit per IP, and a total can never exceed the sum of that player's best rounds. Scores are still computed in the browser, so a determined cheater can fake plausible numbers: fine for friends and classes, not for prizes.

**Moderation:** open `/api/scores?a=admin&k=<ADMIN_KEY>` to list players with ids, then `/api/scores?a=del&pid=<id>&k=<ADMIN_KEY>` to remove one.
