import seasonJson from "@/data/season.json";
import w01 from "@/data/weeks/2026/01.json";
import w02 from "@/data/weeks/2026/02.json";
import w03 from "@/data/weeks/2026/03.json";
import w04 from "@/data/weeks/2026/04.json";
import w05 from "@/data/weeks/2026/05.json";
import w06 from "@/data/weeks/2026/06.json";
import w07 from "@/data/weeks/2026/07.json";
import w08 from "@/data/weeks/2026/08.json";
import w09 from "@/data/weeks/2026/09.json";
import w10 from "@/data/weeks/2026/10.json";
import { buildEspnWeek, clampWeek, getCurrentWeekInfo } from "./espn";
import { isStubBox } from "./scoring";
import { MAX_WEEK, MIN_WEEK, SEASON_YEAR } from "./site";
import type { EspnWeekPayload, Player, WeekBox, WeekFile } from "./types";
import { allPlayers } from "./players";

const STATIC_WEEKS: WeekFile[] = [
  w01,
  w02,
  w03,
  w04,
  w05,
  w06,
  w07,
  w08,
  w09,
  w10,
] as WeekFile[];

export const seasonMeta = seasonJson as {
  year: number;
  brand: string;
  tagline: string;
  defaultWeek: number;
  weeksInBook: number;
  lastUpdated: string | null;
};

export function staticWeekNumbers(): number[] {
  return STATIC_WEEKS.map((w) => w.week).sort((a, b) => a - b);
}

export function getStaticWeek(week: number): WeekFile | undefined {
  return STATIC_WEEKS.find((w) => w.week === week);
}

export function latestStaticWeek(): number {
  return Math.max(...staticWeekNumbers());
}

export async function resolveDefaultWeek(): Promise<{ week: number; source: "espn" | "static"; status: string }> {
  const fallback = seasonMeta.defaultWeek || latestStaticWeek();
  try {
    const live = await getCurrentWeekInfo();
    if (live.ok && live.week >= MIN_WEEK && live.week <= MAX_WEEK) {
      return { week: live.week, source: "espn", status: live.status };
    }
  } catch {
    // ESPN is optional; stamped weeks still render.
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
    // keep static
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

export function mergeBox(stamped: WeekBox | undefined, live: WeekBox | undefined): WeekBox {
  if (stamped && !isStubBox(stamped)) return stamped;
  if (live) return live;
  return stamped || { result: "—", snaps: 0, ppr: "—" };
}

export async function boxesForWeek(week: number): Promise<{
  week: number;
  season: number;
  status: string;
  lastUpdated: string | null;
  boxes: Record<string, WeekBox>;
  live: boolean;
}> {
  const stamped = getStaticWeek(week);
  const needsLive = !stamped || stamped.status === "provisional" || week > latestStaticWeek();
  const live = needsLive ? await getLiveWeek(week) : null;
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
  };
}

export function playerBox(player: Player, boxes: Record<string, WeekBox>): WeekBox {
  return boxes[player.id] || { result: "—", snaps: 0, ppr: "—" };
}
