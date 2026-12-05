# Touchline

A responsive football hub for live scores, upcoming fixtures, league tables, recent results, and team, player, and match details. Covers the Premier League, La Liga, Bundesliga, Serie A, Ligue 1, and the UEFA Champions League.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`. The output is written to `dist/`.

## Deploy to Vercel

Deploy the project root: the folder containing `package.json`, `vercel.json`, and the `api/` directory. Set the Vercel root directory to that folder, use the Vite framework preset, build command `npm run build`, and output directory `dist`.

`api/espn.js` is the serverless proxy for ESPN's public feed. Keep it in the `api/` directory at the project root so fixture, standings, news, and match detail requests return JSON. `vercel.json` sends client-side app routes to the Vite entry point.

## Data sources

- ESPN's public soccer feed provides standings, scores, fixtures, squads, match lineups, and stats. It is unofficial and may change without notice.
- TheSportsDB provides player profiles and trophies.
