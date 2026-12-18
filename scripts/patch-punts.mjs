#!/usr/bin/env node
/**
 * Patch stored week boxes with real nflverse play-by-play punting.
 *
 *   node scripts/patch-punts.mjs
 *   node scripts/patch-punts.mjs --from 2026 --to 2026
 *
 * Never invents numbers. Weeks with no PBP punts for a player stay unchanged.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyPuntsToBoxes, gsisByPlayerId, loadPuntWeeks, puntsForWeek } from "./pbp-punts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(root, ".nflverse-cache");

function parseArgs(argv) {
  let from = 2012;
  let to = 2026;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--from" && argv[i + 1]) from = Number(argv[++i]);
    else if (a.startsWith("--from=")) from = Number(a.slice(7));
    else if (a === "--to" && argv[i + 1]) to = Number(argv[++i]);
    else if (a.startsWith("--to=")) to = Number(a.slice(5));
  }
  return { from, to };
}

function loadPlayers() {
  const current = JSON.parse(fs.readFileSync(path.join(root, "data", "players.json"), "utf8"));
  const historyPath = path.join(root, "data", "players-history.json");
  const history = fs.existsSync(historyPath) ? JSON.parse(fs.readFileSync(historyPath, "utf8")) : {};
  return gsisByPlayerId(current, history.players || []);
}

async function patchYear(year, gsisById) {
  const dir = path.join(root, "data", "weeks", String(year));
  if (!fs.existsSync(dir)) {
    console.warn(`skip ${year}: no week directory`);
    return { year, files: 0, applied: 0 };
  }
  let byGsis;
  try {
    byGsis = await loadPuntWeeks(year, CACHE);
  } catch (err) {
    console.warn(`skip ${year}: PBP unavailable (${err.message})`);
    return { year, files: 0, applied: 0 };
  }
  const files = fs
    .readdirSync(dir)
    .filter((name) => /^\d{2}\.json$/.test(name))
    .sort();
  let applied = 0;
  let wrote = 0;
  for (const name of files) {
    const file = path.join(dir, name);
    const payload = JSON.parse(fs.readFileSync(file, "utf8"));
    const week = Number(payload.week) || Number(name.slice(0, 2));
    const weekPunts = puntsForWeek(byGsis, week);
    const n = applyPuntsToBoxes(payload.players || {}, gsisById, weekPunts);
    if (!n) continue;
    applied += n;
    fs.writeFileSync(file, JSON.stringify(payload, null, 2) + "\n");
    wrote += 1;
  }
  console.log(`${year}: ${byGsis.size} PBP punters, ${applied} boxes on ${wrote} week files`);
  return { year, files: wrote, applied };
}

async function main() {
  const { from, to } = parseArgs(process.argv.slice(2));
  const gsisById = loadPlayers();
  console.log(`Patching punts ${from}–${to} (${gsisById.size} gsis ids)`);
  for (let year = from; year <= to; year++) {
    await patchYear(year, gsisById);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
