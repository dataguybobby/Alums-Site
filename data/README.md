# Site data

Typed JSON is the source of truth. Pages never hardcode the current week. Completed NFL weeks are stored in git so visitors and deploys do not call ESPN for the past.

| File | What it is |
|---|---|
| `desks.json` | The five school desks (slug, colors, seal). |
| `players.json` | Roster, bios, fantasy chips, plus `gsisId` / `espnIds` from nflverse. |
| `weeks/2026/NN.json` | Durable week snapshots. nflverse first; ESPN only if nflverse has no rows yet. |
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

Re-extract from the retired vanilla files (git history) with `npm run extract` only if those files are checked out.
