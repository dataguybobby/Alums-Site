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
