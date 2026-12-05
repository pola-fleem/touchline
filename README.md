# Touchline

A responsive football hub for live scores, upcoming fixtures, league tables, recent results, and team, player, and match details. Covers the Premier League, La Liga, Bundesliga, Serie A, Ligue 1, and the UEFA Champions League.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

The built site is written to `dist/`.

## Deploy to Vercel

Import the project folder containing `package.json` into Vercel. Use the Vite framework preset, `npm run build` as the build command, and `dist` as the output directory. Vercel will install dependencies from `package-lock.json`.

The Vercel rewrites route ESPN feed requests through the deployment and send app routes, such as team and match pages, to the React app.

## Data sources

- ESPN's public soccer feed provides standings, scores, fixtures, squads, match lineups, and stats. It is unofficial and may change without notice.
- TheSportsDB provides player profiles and trophies.
