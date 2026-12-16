# The Alums

Sunday scoreboard for five college trees in the NFL: ProDucks (Oregon), ProTide (Alabama), ProBucks (Ohio State), ProDawgs (Georgia), and ProLions (Penn State).

This is a Next.js (App Router, TypeScript) rebuild of the original static HTML site, meant to deploy on Vercel.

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

No environment variables are required. Box scores come from ESPN's public site API (`site.api.espn.com`). Do not add API keys.

## How data updates

Hand-stamped weeks live in `data/weeks/2026/NN.json` (weeks 1–10 today). Player bios, desks, news, prospects, and shop copy live as JSON next to them (`data/players.json`, `data/desks.json`, `data/news.json`, `data/season.json`).

`data/season.json` holds `defaultWeek` as a fallback. On the live site the default week is **not hardcoded in the templates**. It comes from:

1. ESPN's current regular-season week (if the scoreboard fetch succeeds).
2. If that week is still fully `STATUS_SCHEDULED`, the board falls back one week so you see the last completed slate.
3. If ESPN is down, `data/season.json` `defaultWeek`.

Headings such as "Week N board" and "N Weeks in the book" are derived from that same data.

The five desks share one dynamic route (`app/[desk]/…`). Player pages work for every school at `/{desk}/player/{id}/`.

### ESPN refresh (no secrets)

- Server pages fetch `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard` and per-game summaries, then match names / ESPN athlete ids from the roster.
- Static week files win when they have a real line. ESPN **fills gaps** (empty stubs, pending Monday-night games, and weeks after the last stamp).
- ISR: pages revalidate about every hour (`revalidate = 3600`). ESPN fetches use `next.revalidate` (5 minutes for the current week, 24 hours for finished weeks) and the cache tag `espn`.
- Vercel Cron (`vercel.json`): `0 11 * * 1,2,5` (04:00 Pacific Fri/Mon/Tue) hits `/api/cron/refresh/`, which revalidates the `espn` tag and the desk routes.
- Manual check: `GET /api/health/` (includes the ESPN status code) and `GET /api/week/14/`. Trailing slashes match the App Router config.

If you stamp a new week by hand, add `data/weeks/2026/11.json` (copy an existing file), bump `defaultWeek` in `data/season.json` if you want a fallback, and open a PR. You do not have to stamp weeks for the board to move — the cron + ESPN fill will.

## Deploy on Vercel (Bobby)

Do **not** change DNS or Cloudflare until the Vercel preview looks right.

1. In Vercel: **Add New… → Project** and import `dataguybobby/Alums-Site`.
2. Framework preset: **Next.js**. Root directory: repository root. Build command `npm run build`, output is the Next default. Node 20+.
3. Environment variables: none.
4. Deploy. Confirm `/`, `/producks/`, `/probucks/player/stroud/`, `/api/health`, and `/api/week/14`.
5. Cron: Vercel Hobby/Pro will pick up `vercel.json`. The first scheduled run is Friday/Monday/Tuesday 11:00 UTC.
6. Point `thealums.com` at Vercel:
   - Vercel project → **Domains** → add `thealums.com` and `www.thealums.com`.
   - Set **www → apex** redirect in Vercel (Domains → www → Redirect to thealums.com).
   - At the registrar / Cloudflare DNS, change nameservers **or** replace the apex `A`/`AAAA` and `www` `CNAME` with the records Vercel shows. Prefer Vercel handling HTTPS and the www redirect.
   - Do not keep the site on Cloudflare Workers/Pages once Vercel is live, or you will have two origins.

## URLs

Pretty desk paths (`/producks/`, `/producks/stats/`, …) are canonical. Legacy `.html` URLs and `/producks/player.html?id=herbert` redirect. `/producks/fantasy` still 301s to stats. `/producks/herbert` redirects to `/producks/player/herbert/`.

Internal files from the old static root (`BOT.md`, `DESIGN.txt`, Worker source) are not served.

## License / affiliation

Independent fan site. Not affiliated with any university, the NFL, or the CFL.
