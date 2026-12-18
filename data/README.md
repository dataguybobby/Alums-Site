# Site data

Typed JSON is the source of truth. Pages never hardcode the current week. Completed NFL weeks are stored in git so visitors and deploys do not call ESPN for the past.

| File | What it is |
|---|---|
| `desks.json` | The five school desks (slug, colors, seal). |
| `players.json` | Roster, bios, fantasy chips, plus `gsisId` / `espnIds` from nflverse. |
| `weeks/2026/NN.json` | Durable week snapshots. nflverse first; ESPN only if nflverse has no rows yet. |
| `weeks/2012`–`weeks/2025` | Historical regular-season snapshots (nflverse). Career tables, former player pages, and `/season/YYYY/` desks read these files. |
| `players-history.json` | Alumni who appear on 2012–2025 NFL weekly rosters, keyed by gsis id. Current `players.json` ids are reused when the gsis matches. |
| `history-report.json` | Pull notes: counts, unmatched rows, missing fields, college near-misses. |
| `season.json` | Fallback `defaultWeek` if ESPN is down. Updated by the snapshot script. |
| `news.json` | Oregon desk copy. Other desks only show items whose `playerIds` belong to that school. |
| `prospects.json` | Oregon 2027 watch list. |
| `shop.json` | Affiliate placeholders (shop pages are still “coming soon”). |

## Snapshots

```bash
npm run snapshot -- --latest
npm run snapshot -- --week 14
npm run snapshot -- --week 11 --week 12 --week 13 --week 14
```

The script downloads nflverse player-week stats (`stats_player_week_YYYY.csv.gz`), the players table (for `gsis_id` / `espn_id`), schedules, and snap counts. It maps our roster by college + name, writes `data/weeks/2026/NN.json` with `status` (`final` or `provisional`), `source`, and `pulledAt`, and refreshes ids on `players.json`.

If nflverse does not have that week yet, it falls back to `site.api.espn.com` and stamps `source: "espn"`.

A GitHub Action (Tuesday and Friday mornings, Pacific) runs `--latest` and opens or updates a `data/snapshots` PR. Merge that PR to store the week in git and trigger the Vercel redeploy. No secrets beyond `GITHUB_TOKEN`. No Vercel Blob.

The app reads committed JSON first. ESPN is requested only for the current / in-progress week (and then only until a snapshot exists).

Historical seasons (career tables, former player pages, and desk season picker):

```bash
npm run history
npm run history -- --from 2012 --to 2012
```

That downloads nflverse weekly rosters, player-week stats, schedules, and snap counts (snap files are empty for 2012). College is an exact token in `college` / `college_name` split on `;`, so Alabama A&M and Georgia Tech are excluded. Regular season only (`seasonType: "REG"`); postseason weeks are not stored. CFL is not in nflverse and is not added.

Re-extract from the retired vanilla files (git history) with `npm run extract` only if those files are checked out.
