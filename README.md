# The Alums

Sunday scoreboard for five college trees in the NFL: ProDucks (Oregon), ProTide (Alabama), ProBucks (Ohio State), ProDawgs (Georgia), and ProLions (Penn State).

This is a Next.js 16 (App Router, TypeScript) rebuild of the original static HTML site, meant to deploy on Vercel. Node 20.9+ is required.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
npm run lint
npm run typecheck
npm run check-data
npm run build
```

No environment variables are required. Do not add API keys.

## How data updates

Completed weeks are **files in git**, not a live ESPN call. Player bios, desks, news, prospects, and shop copy live in `data/*.json`. Roster rows include nflverse `gsisId` and `espnIds`.

`data/season.json` holds `defaultWeek` as a fallback. On the live site the default week is **not hardcoded in the templates**. It comes from:

1. ESPN's current regular-season week (if the scoreboard fetch succeeds).
2. If that week is still fully `STATUS_SCHEDULED`, the board falls back one week so you see the last completed slate.
3. If ESPN is down, `data/season.json` `defaultWeek`.

Headings such as "Week N board" and "N Weeks in the book" are derived from that same data.

The five desks share one dynamic route (`app/[desk]/…`). Player pages work for every school at `/{desk}/player/{id}/`.

### Snapshots (nflverse, then ESPN)

- Primary source for a finished week: nflverse [stats_player](https://github.com/nflverse/nflverse-data/releases/tag/stats_player) weekly CSV (`stats_player_week_2026.csv.gz`), plus schedules and snap counts. Open license, no key.
- `npm run snapshot -- --week N` writes `data/weeks/2026/NN.json` (`status`, `source`, `pulledAt`). `--latest` stamps the last week nflverse has.
- If nflverse has no rows for that week yet, the script falls back to `site.api.espn.com`.
- GitHub Action (Tue/Fri 08:00 Pacific) runs `--latest` and opens or updates a `data/snapshots` PR. Merge it; the merge is what Vercel deploys. `GITHUB_TOKEN` only. No Vercel Blob, no extra env vars.
- **At request time:** committed JSON first. ESPN is fetched only for the current or in-progress week (same ISR / Data Cache as before: `revalidate = 3600` on pages, 5 minutes for the live scoreboard, 24 hours for finished ESPN pulls, cache tag `espn`). Past weeks never hit ESPN.
- Vercel Cron (`vercel.json`) still revalidates the live ESPN tag for the in-progress week (`revalidateTag("espn", "max")` in Next 16).
- Manual check: `GET /api/health/` and `GET /api/week/14/` (`source` should be `nflverse` for a snapshotted week).

See `data/README.md` for the file map.

## Deploy on Vercel (Bobby)

Do **not** change DNS or Cloudflare until the Vercel preview looks right.

1. In Vercel: **Add New… → Project** and import `dataguybobby/Alums-Site`.
2. Framework preset: **Next.js**. Root directory: repository root. Build command `npm run build` (Turbopack is the Next 16 default). Node **20.9+**.
3. Environment variables: none.
4. Deploy. Confirm `/`, `/producks/`, `/probucks/player/stroud/`, `/api/health`, and `/api/week/14`.
5. Cron: Vercel Hobby/Pro will pick up `vercel.json`. The first scheduled run is Friday/Monday/Tuesday 11:00 UTC.
6. Point `thealums.com` at Vercel:
   - Vercel project → **Domains** → add `thealums.com` and `www.thealums.com`.
   - Set **www → apex** redirect in Vercel (Domains → www → Redirect to thealums.com).
   - At the registrar / Cloudflare DNS, change nameservers **or** replace the apex `A`/`AAAA` and `www` `CNAME` with the records Vercel shows. Prefer Vercel handling HTTPS and the www redirect.
   - Do not keep the site on Cloudflare Workers/Pages once Vercel is live, or you will have two origins.

## URLs

Pretty desk paths (`/producks/`, `/producks/stats/`, …) are canonical. Legacy `.html` URLs and `/producks/player.html?id=herbert` redirect (308s in `proxy.ts`, Next 16’s replacement for `middleware.ts`). `/producks/fantasy` still 301s to stats. `/producks/herbert` redirects to `/producks/player/herbert/`.

Internal files from the old static root (`BOT.md`, `DESIGN.txt`, Worker source) are not served.

## License / affiliation

Independent fan site. Not affiliated with any university, the NFL, or the CFL.
