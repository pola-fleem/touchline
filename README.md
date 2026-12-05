# Touchline
Football site: React + Vite + Tailwind 4 + GSAP. No API keys needed.

Sources
- ESPN public feed (unofficial): standings, results and fixtures with scores and kick-off times, squads, match lineups and stats, top scorers (counted from goal events)
- TheSportsDB (free key `123`): player photos, bio, trophies

    npm install
    npm run dev

Requests to ESPN go through a proxy (`/espn`): the Vite dev server locally, a rewrite in `vercel.json` when deployed on Vercel.
ESPN's feed is undocumented and can change without notice.
