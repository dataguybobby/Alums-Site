#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAP = {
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

function rewriteIds(obj) {
  if (Array.isArray(obj)) return obj.map(rewriteIds);
  if (obj && typeof obj === "object") {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      const key = MAP[k] || k;
      out[key] = rewriteIds(v);
    }
    return out;
  }
  return obj;
}

const playersPath = path.join(root, "data", "players.json");
const players = JSON.parse(fs.readFileSync(playersPath, "utf8"));
for (const p of players) {
  const next = MAP[p.id];
  if (!next) continue;
  const occupant = players.find((x) => x.id === next && x !== p);
  if (occupant) {
    const team = String(occupant.team || "x").toLowerCase();
    occupant.id = `${next}-${team}`;
  }
  p.id = next;
}
fs.writeFileSync(playersPath, `${JSON.stringify(players, null, 2)}\n`);

const newsPath = path.join(root, "data", "news.json");
const news = JSON.parse(fs.readFileSync(newsPath, "utf8"));
for (const item of news) {
  item.playerIds = (item.playerIds || []).map((id) => MAP[id] || id);
}
fs.writeFileSync(newsPath, `${JSON.stringify(news, null, 2)}\n`);

const weekDir = path.join(root, "data", "weeks", "2026");
for (const file of fs.readdirSync(weekDir).filter((f) => f.endsWith(".json"))) {
  const week = JSON.parse(fs.readFileSync(path.join(weekDir, file), "utf8"));
  week.players = rewriteIds(week.players);
  fs.writeFileSync(path.join(weekDir, file), `${JSON.stringify(week, null, 2)}\n`);
}

console.log(`renamed ${Object.keys(MAP).length} player slugs`);
