/** Old player ids that 308 to hyphenated full-name slugs. */
export const PLAYER_SLUG_REDIRECTS: Record<string, string> = {
  acarter: "abdul-carter",
  dsmith: "devonta-smith",
  evanwilliams: "evan-williams",
  gwilson: "garrett-wilson",
  jpj: "jackson-powers-johnson",
  jamalhill: "jamal-hill",
  jcook: "james-cook",
  jwilliams: "jameson-williams",
  jbrisker: "jaquan-brisker",
  jsn: "jaxon-smith-njigba",
  juwan: "juwan-johnson",
  kallen: "kaytron-allen",
  mhj: "marvin-harrison-jr",
  noahsewell: "noah-sewell",
  pherbert: "patrick-herbert",
  roquan: "roquan-smith",
  sjones: "steven-jones",
  tez: "tez-johnson",
  zbranch: "zachariah-branch",
};

export function canonicalPlayerId(id: string): string {
  return PLAYER_SLUG_REDIRECTS[id] || id;
}

const RESERVED = new Set([
  "roster",
  "stats",
  "news",
  "draft",
  "shop",
  "about",
  "player",
  "week",
  "season",
  "fantasy",
  "players",
  "opengraph-image",
  "twitter-image",
  "icon",
  "apple-icon",
]);

function isDesk(value: string): boolean {
  return value === "producks" || value === "protide" || value === "probucks" || value === "prodawgs" || value === "prolions";
}

/** Final pathname (always with a trailing slash) for a one-hop 308, or null. */
export function legacyRedirectPath(pathname: string, searchId?: string | null): string | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 3 && isDesk(parts[0]) && parts[1] === "player") {
    const next = canonicalPlayerId(parts[2]);
    if (next !== parts[2]) return `/${parts[0]}/player/${next}/`;
    return null;
  }
  if (parts.length === 2 && isDesk(parts[0])) {
    const desk = parts[0];
    const page = parts[1];
    if (page === "player.html" || page === "player.htm") {
      return searchId ? `/${desk}/player/${canonicalPlayerId(searchId)}/` : `/${desk}/roster/`;
    }
    if (!RESERVED.has(page) && !page.includes(".")) {
      return `/${desk}/player/${canonicalPlayerId(page)}/`;
    }
  }
  return null;
}
