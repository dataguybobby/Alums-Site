import { canonicalPlayerId, legacyRedirectPath } from "../lib/player-slugs.ts";

const cases: Array<[string, string | null, string | null]> = [
  ["/producks/player.html", "herbert", "/producks/player/herbert/"],
  ["/producks/player.htm", "herbert", "/producks/player/herbert/"],
  ["/producks/player.html", "evanwilliams", "/producks/player/evan-williams/"],
  ["/producks/player.html", null, "/producks/roster/"],
  ["/producks/herbert", null, "/producks/player/herbert/"],
  ["/producks/herbert/", null, "/producks/player/herbert/"],
  ["/producks/acarter", null, "/producks/player/abdul-carter/"],
  ["/producks/player/evanwilliams", null, "/producks/player/evan-williams/"],
  ["/producks/player/evanwilliams/", null, "/producks/player/evan-williams/"],
  ["/producks/player/herbert", null, null],
  ["/producks/player/herbert/", null, null],
  ["/producks/roster", null, null],
  ["/producks/stats/", null, null],
  ["/producks/opengraph-image", null, null],
  ["/producks/opengraph-image/", null, null],
  ["/producks/player/herbert/opengraph-image", null, null],
  ["/producks/season", null, null],
  ["/producks/season/", null, null],
  ["/producks/season/2020", null, null],
  ["/producks/season/2020/", null, null],
];

const errors: string[] = [];
for (const [path, id, expected] of cases) {
  const got = legacyRedirectPath(path, id);
  if (got !== expected) errors.push(`${path} id=${id} → ${got} (expected ${expected})`);
  if (got && !got.endsWith("/")) errors.push(`${path} missing trailing slash: ${got}`);
}
if (canonicalPlayerId("herbert") !== "herbert") errors.push("herbert should stay herbert");
if (canonicalPlayerId("evanwilliams") !== "evan-williams") errors.push("evanwilliams map");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`ok: ${cases.length} legacy redirect cases`);
