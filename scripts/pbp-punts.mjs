/**
 * Aggregate regular-season punts from nflverse play-by-play.
 * Never invents numbers — empty kick_distance is omitted, not zero-filled.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureCached, forEachCsvFile } from "./nflverse-csv.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function pbpUrl(year) {
  return `https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_${year}.csv.gz`;
}

export function formatPuntLine({ punts = 0, yards = 0, in20 = 0, tb = 0, long = 0 }) {
  if (!punts && !yards) return "";
  const bits = [];
  if (punts && yards) bits.push(`${punts} punts, ${yards} yds`);
  else if (punts) bits.push(`${punts} punts`);
  else bits.push(`${yards} yds`);
  if (punts && yards) bits.push(`${(yards / punts).toFixed(1)} avg`);
  if (in20) bits.push(`${in20} in 20`);
  if (long) bits.push(`lng ${long}`);
  if (tb) bits.push(`${tb} TB`);
  return bits.join(", ");
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function truthy(v) {
  const s = String(v || "").toLowerCase().trim();
  if (s === "1" || s === "true" || s === "t" || s === "1.0") return true;
  const n = Number(s);
  return n === 1;
}

export function puntsForWeek(byGsis, week) {
  const map = new Map();
  for (const [gsis, weeks] of byGsis) {
    const agg = weeks.get(week);
    if (agg) map.set(gsis, agg);
  }
  return map;
}

export async function loadPuntWeeks(year, cacheDir) {
  const url = pbpUrl(year);
  const file = await ensureCached(url, cacheDir);
  /** @type {Map<string, Map<number, { punts: number; yards: number; in20: number; tb: number; long: number }>>} */
  const byGsis = new Map();
  await forEachCsvFile(file, (row) => {
    const seasonType = String(row.season_type || row.seasonType || "REG").toUpperCase();
    if (seasonType && seasonType !== "REG") return;
    const playType = String(row.play_type || row.playType || "").toLowerCase();
    const attempt = truthy(row.punt_attempt) || playType === "punt";
    if (!attempt) return;
    const gsis = String(row.punter_player_id || row.punter_id || "").trim();
    if (!gsis) return;
    const week = num(row.week);
    if (!week) return;
    const yards = num(row.kick_distance || row.punt_yards);
    const in20 = truthy(row.punt_inside_twenty) || truthy(row.punt_inside_20) ? 1 : 0;
    const tb = truthy(row.punt_in_endzone) || truthy(row.touchback) ? 1 : 0;
    const long = yards;
    let weeks = byGsis.get(gsis);
    if (!weeks) {
      weeks = new Map();
      byGsis.set(gsis, weeks);
    }
    const prev = weeks.get(week) || { punts: 0, yards: 0, in20: 0, tb: 0, long: 0 };
    prev.punts += 1;
    if (yards) prev.yards += yards;
    prev.in20 += in20;
    prev.tb += tb;
    if (long > prev.long) prev.long = long;
    weeks.set(week, prev);
  });
  return byGsis;
}

export function applyPuntsToBoxes(boxes, gsisById, weekPunts) {
  let applied = 0;
  for (const [id, box] of Object.entries(boxes || {})) {
    const gsis = gsisById.get(id);
    if (!gsis) continue;
    const agg = weekPunts.get(gsis);
    if (!agg) continue;
    const line = formatPuntLine(agg);
    if (!line) continue;
    box.punt = line;
    applied += 1;
  }
  return applied;
}

export function gsisByPlayerId(currentPlayers, historyPlayers = []) {
  const map = new Map();
  for (const p of historyPlayers) {
    if (p.id && p.gsisId) map.set(p.id, p.gsisId);
  }
  for (const p of currentPlayers) {
    if (p.id && p.gsisId) map.set(p.id, p.gsisId);
  }
  return map;
}

export { root };
