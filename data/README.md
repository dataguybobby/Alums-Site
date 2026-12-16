# Site data

Typed JSON is the source of truth. Pages never hardcode the current week.

| File | What it is |
|---|---|
| `desks.json` | The five school desks (slug, colors, seal). |
| `players.json` | Roster, bios, fantasy chips. No week lines here as the live source. |
| `weeks/2026/NN.json` | Hand-stamped ESPN boxes. These win over the live feed when the line is real. |
| `season.json` | Fallback `defaultWeek` if ESPN is down. |
| `news.json` | Oregon desk copy. Other desks only show items whose `playerIds` belong to that school. |
| `prospects.json` | Oregon 2027 watch list. |
| `shop.json` | Affiliate placeholders (shop pages are still “coming soon”). |

To stamp a week by hand, copy `weeks/2026/10.json` to `11.json` and fill `players`. You do not have to — `/api/cron/refresh` plus ISR will fill later weeks from ESPN.

Re-extract from the retired vanilla files (git history) with `npm run extract` only if those files are checked out.
