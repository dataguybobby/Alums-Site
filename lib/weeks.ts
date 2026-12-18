import fs from "node:fs";
import path from "node:path";
import seasonJson from "@/data/season.json";
import { buildEspnWeek, clampWeek, getCurrentWeekInfo } from "./espn";
import { allPlayers } from "./players";
import { hasStatText, isStubBox } from "./scoring";
import { seasonBoardBoxes, weekPlayed } from "./season";
import { MIN_TICKER_LINES, mergeTickerBoxes } from "./ticker";
import { MAX_WEEK, MIN_WEEK, SEASON_YEAR } from "./site";
import type { EspnWeekPayload, Player, WeekBox, WeekFile } from "./types";

export const seasonMeta = seasonJson as {
  year: number;
  brand: string;
  tagline: string;
  defaultWeek: number;
  weeksInBook: number;
  lastUpdated: string | null;
};

function weeksDir(): string {
  return path.join(process.cwd(), "data", "weeks", String(SEASON_YEAR));
}

let snapshotCache: WeekFile[] | null = null;

function loadSnapshots(): WeekFile[] {
  if (snapshotCache && process.env.NODE_ENV === "production") return snapshotCache;
  const dir = weeksDir();
  if (!fs.existsSync(dir)) return [];
  const weeks = fs
    .readdirSync(dir)
    .filter((name) => /^\d{2}\.json$/.test(name))
    .map((name) => {
      const raw = fs.readFileSync(path.join(dir, name), "utf8");
      return JSON.parse(raw) as WeekFile;
    })
    .sort((a, b) => a.week - b.week);
  snapshotCache = weeks;
  return weeks;
}

export function staticWeekNumbers(): number[] {
  return loadSnapshots().map((w) => w.week);
}

export function getStaticWeek(week: number): WeekFile | undefined {
  return loadSnapshots().find((w) => w.week === week);
}

export function latestStaticWeek(): number {
  const nums = staticWeekNumbers();
  return nums.length ? Math.max(...nums) : seasonMeta.defaultWeek || MIN_WEEK;
}

export function latestSnapshotUpdated(): string | null {
  const dates = loadSnapshots()
    .map((week) => week.lastUpdated)
    .filter((value): value is string => Boolean(value))
    .sort();
  return dates.length ? dates[dates.length - 1] : seasonMeta.lastUpdated;
}

export async function resolveDefaultWeek(): Promise<{ week: number; source: "espn" | "static"; status: string }> {
  const fallback = seasonMeta.defaultWeek || latestStaticWeek();
  try {
    const live = await getCurrentWeekInfo();
    if (live.ok && live.week >= MIN_WEEK && live.week <= MAX_WEEK) {
      return { week: live.week, source: "espn", status: live.status };
    }
  } catch {
    // ESPN is optional; committed snapshots still render.
  }
  return { week: fallback, source: "static", status: "final" };
}

export async function availableWeeks(): Promise<number[]> {
  const staticMax = latestStaticWeek();
  let max = staticMax;
  try {
    const live = await getCurrentWeekInfo();
    if (live.ok) max = Math.max(max, live.week);
  } catch {
    // keep snapshots
  }
  const out: number[] = [];
  for (let n = MIN_WEEK; n <= max; n++) out.push(n);
  return out;
}

export function parseWeekParam(raw: string | string[] | undefined, fallback: number, allowed: number[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(value);
  if (allowed.includes(n)) return n;
  return fallback;
}

export async function getLiveWeek(week: number): Promise<EspnWeekPayload | null> {
  const valid = clampWeek(week);
  if (!valid) return null;
  try {
    return await buildEspnWeek(valid, allPlayers);
  } catch {
    return null;
  }
}

const LIVE_TEXT_FIELDS = ["pass", "rush", "recLine", "def", "olLine", "kick", "punt", "ret", "st", "note"] as const;
const LIVE_NUM_FIELDS = [
  "tgt",
  "rec",
  "recYds",
  "recTD",
  "tackles",
  "sacks",
  "tfl",
  "pd",
  "defInt",
  "ff",
  "qbHits",
  "fgMade",
  "fgAtt",
  "xpMade",
  "xpAtt",
  "rushTD",
] as const;

export function mergeBox(stamped: WeekBox | undefined, live: WeekBox | undefined): WeekBox {
  if (!live) return stamped || { result: "—", snaps: 0, ppr: "—" };
  if (!stamped || isStubBox(stamped)) return live;
  const out: WeekBox = { ...stamped };
  for (const key of LIVE_TEXT_FIELDS) {
    if (!hasStatText(out[key]) && hasStatText(live[key])) out[key] = live[key];
  }
  for (const key of LIVE_NUM_FIELDS) {
    if (out[key] == null && live[key] != null) out[key] = live[key];
  }
  if (!hasStatText(out.ppr) && live.ppr != null && live.ppr !== "") out.ppr = live.ppr;
  if ((out.snaps == null || out.snaps === "" || out.snaps === "—") && live.snaps != null) {
    out.snaps = live.snaps;
  }
  return out;
}

function espnForWeek(
  week: number,
  live: { ok: boolean; week: number; status: string },
  stamped: WeekFile | undefined,
): boolean {
  if (!live.ok || week !== live.week) return false;
  if (live.status === "in_progress" || live.status === "scheduled") return true;
  return !stamped;
}

export async function boxesForWeek(week: number): Promise<{
  week: number;
  season: number;
  status: string;
  lastUpdated: string | null;
  boxes: Record<string, WeekBox>;
  live: boolean;
  source: string;
}> {
  const stamped = getStaticWeek(week);
  let liveInfo = { ok: false, week: 0, status: "error" };
  try {
    liveInfo = await getCurrentWeekInfo();
  } catch {
    liveInfo = { ok: false, week: 0, status: "error" };
  }

  const needEspn = espnForWeek(week, liveInfo, stamped);
  const live = needEspn ? await getLiveWeek(week) : null;
  const boxes: Record<string, WeekBox> = { ...(stamped?.players || {}) };
  if (live) {
    for (const [id, box] of Object.entries(live.players)) {
      boxes[id] = mergeBox(boxes[id], box);
    }
  }
  return {
    week,
    season: stamped?.season || live?.season || SEASON_YEAR,
    status: live?.status || stamped?.status || "final",
    lastUpdated: live?.pulledAt || stamped?.lastUpdated || seasonMeta.lastUpdated,
    boxes,
    live: !!live,
    source: live ? "espn" : stamped?.source || "snapshot",
  };
}

export function playerBox(player: Player, boxes: Record<string, WeekBox>): WeekBox {
  return boxes[player.id] || { result: "—", snaps: 0, ppr: "—" };
}

/** Prefer the live week; if it's still in progress or thin, fill from the previous week. */
export async function boxesForTicker(): Promise<Record<string, WeekBox>> {
  const fallback = await resolveDefaultWeek();
  const packed = await boxesForWeek(fallback.week);
  let boxes = packed.boxes;
  const played = Object.values(boxes).filter((box) => weekPlayed(box)).length;
  const thin = packed.status !== "final" || played < MIN_TICKER_LINES;
  if (thin && fallback.week > 1) {
    const previous = (await boxesForWeek(fallback.week - 1)).boxes;
    boxes = mergeTickerBoxes(boxes, previous);
  }
  return boxes;
}

export async function boxesForSeasonSoFar(weeks: number[]): Promise<Record<string, WeekBox>> {
  const packed = await Promise.all(weeks.map((n) => boxesForWeek(n)));
  return seasonBoardBoxes(packed.map((row) => row.boxes));
}
