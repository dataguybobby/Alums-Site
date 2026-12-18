const AN_WORDS = new Set([
  "OL",
  "OT",
  "OG",
  "OC",
  "OLB",
  "ILB",
  "LB",
  "IR",
  "S",
  "FS",
  "SS",
  "EDGE",
  "RB",
]);

export function hasValue(value: unknown): boolean {
  if (value == null) return false;
  const text = String(value).trim();
  return text !== "" && text !== "—" && text !== "-" && text !== "0";
}

export function article(word: string): "a" | "an" {
  const token = word.trim().split(/\s+/)[0] || "";
  if (AN_WORDS.has(token.toUpperCase())) return "an";
  return /^[aeiou]/i.test(token) ? "an" : "a";
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return Math.abs(count) === 1 ? singular : pluralForm;
}

export function countNoun(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${plural(count, singular, pluralForm)}`;
}

const COUNT_NOUNS: Array<[RegExp, string, string]> = [
  [/\b1 tackles\b/gi, "1 tackle", "tackles"],
  [/\b1 snaps\b/gi, "1 snap", "snaps"],
  [/\b1 seasons\b/gi, "1 season", "seasons"],
  [/\b1 targets\b/gi, "1 target", "targets"],
  [/\b1 carries\b/gi, "1 carry", "carries"],
  [/\b1 sacks\b/gi, "1 sack", "sacks"],
  [/\b1 punts\b/gi, "1 punt", "punts"],
  [/\b1 returns\b/gi, "1 return", "returns"],
];

export function fixCountNouns(text: string): string {
  let next = text;
  for (const [pattern, one] of COUNT_NOUNS) {
    next = next.replace(pattern, one);
  }
  return next;
}
