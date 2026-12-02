# Crowd Survival: The Way Home

A browser game about crowd safety, inspired by real crowd disasters such as Itaewon (2022).
Find the safest route home through three rounds (train station, concert exit, New Year's Eve night), 30 seconds each.
Rushing makes you fall ("faster is slower"), crowds surge, and time pressure builds.

Pure static site: **no build step, no dependencies.** Installable as a PWA.

## Files
- `index.html` the whole game (HTML + CSS + JS)
- `manifest.webmanifest`, `icon.svg`, `sw.js` PWA install and offline support
- `vercel.json` optional Vercel config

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
- Leaderboards are stored in the browser (`localStorage`, key `csg1`), so they are per device.
- Controls: drag on screen (farther = faster), or arrows/WASD (hold Shift to run).
