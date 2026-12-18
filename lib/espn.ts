import { cache } from "react";
import {
  ESPN_REVALIDATE_FINAL,
  ESPN_REVALIDATE_LIVE,
  ESPN_SCOREBOARD,
  ESPN_SUMMARY,
  MAX_WEEK,
  MIN_WEEK,
  SEASON_YEAR,
} from "./site";
import { countNoun } from "./grammar";
import { num, pprPass, pprRushRec } from "./scoring";
import type { EspnWeekPayload, Player, WeekBox } from "./types";

const HEADERS = {
  accept: "application/json",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
};

type ScoreboardGame = {
  id: string;
  name: string;
  status: string;
  teams: { id: string; home: boolean; abbr: string; score: number; winner: boolean }[];
};

function espnRevalidate(week: number, currentWeek: number): number {
  return week < currentWeek ? ESPN_REVALIDATE_FINAL : ESPN_REVALIDATE_LIVE;
}

async function espnFetch(url: string, revalidate: number, tag: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    return await fetch(url, {
      headers: HEADERS,
      signal: controller.signal,
      next: { revalidate, tags: ["espn", tag] },
    });
  } finally {
    clearTimeout(timer);
  }
}

export function clampWeek(week: number): number | null {
  if (!Number.isInteger(week) || week < MIN_WEEK || week > MAX_WEEK) return null;
  return week;
}

function normName(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export type RosterIndex = {
  byName: Map<string, string>;
  byEspnId: Map<string, string>;
};

export function buildRosterIndex(players: Player[]): RosterIndex {
  const byName = new Map<string, string>();
  const byEspnId = new Map<string, string>();
  for (const p of players) {
    byName.set(normName(p.name), p.id);
    for (const espnId of p.espnIds || []) {
      byEspnId.set(String(espnId), p.id);
    }
  }
  return { byName, byEspnId };
}

type ScoreboardJson = {
  week?: { number?: number };
  season?: { year?: number; type?: number };
  events?: Array<{
    id: string;
    name: string;
    week?: { number?: number };
    status?: { type?: { name?: string } };
    competitions?: Array<{
      competitors?: Array<{
        id: string;
        homeAway?: string;
        score?: string;
        winner?: boolean;
        team?: { abbreviation?: string };
      }>;
    }>;
  }>;
};

export const fetchScoreboard = cache(async function fetchScoreboard(week?: number): Promise<{
  week: number;
  season: number;
  games: ScoreboardGame[];
  ok: boolean;
  status: number;
}> {
  const params = new URLSearchParams({ seasontype: "2" });
  if (week) {
    params.set("week", String(week));
    params.set("dates", String(SEASON_YEAR));
  }
  const url = `${ESPN_SCOREBOARD}?${params.toString()}`;
  const tag = week ? `espn-week-${week}` : "espn-current";
  const revalidate = week ? espnRevalidate(week, week) : ESPN_REVALIDATE_LIVE;
  const res = await espnFetch(url, revalidate, tag);
  if (!res.ok) {
    return { week: week ?? 0, season: SEASON_YEAR, games: [], ok: false, status: res.status };
  }
  const json = (await res.json()) as ScoreboardJson;
  const games = (json.events || []).map((ev) => {
    const comp = ev.competitions?.[0] || {};
    const teams = (comp.competitors || []).map((c) => ({
      id: c.id,
      home: c.homeAway === "home",
      abbr: c.team?.abbreviation || "",
      score: num(c.score),
      winner: !!c.winner,
    }));
    return {
      id: ev.id,
      name: ev.name,
      status: ev.status?.type?.name || "",
      teams,
    };
  });
  return {
    week: json.week?.number ?? week ?? 0,
    season: json.season?.year ?? SEASON_YEAR,
    games,
    ok: true,
    status: res.status,
  };
});

export const getCurrentWeekInfo = cache(async function getCurrentWeekInfo(): Promise<{
  week: number;
  season: number;
  status: string;
  ok: boolean;
}> {
  try {
    const board = await fetchScoreboard();
    if (!board.ok) return { week: 0, season: SEASON_YEAR, status: "error", ok: false };
    const statuses = board.games.map((g) => g.status);
    const anyLive = statuses.some((s) => s === "STATUS_IN_PROGRESS" || s === "STATUS_HALFTIME");
    const anyFinal = statuses.some((s) => s === "STATUS_FINAL");
    const allScheduled = board.games.length > 0 && statuses.every((s) => s === "STATUS_SCHEDULED");
    let week = board.week;
    let status = "scheduled";
    if (anyLive) status = "in_progress";
    else if (anyFinal) status = "final";
    if (allScheduled && week > MIN_WEEK) {
      // Default the board to the last completed week until Sunday's slate starts.
      week = week - 1;
      status = "final";
    }
    return { week, season: board.season, status, ok: true };
  } catch {
    return { week: 0, season: SEASON_YEAR, status: "error", ok: false };
  }
});

function resultLine(game: ScoreboardGame, teamAbbr: string): string {
  const mine = game.teams.find((t) => t.abbr === teamAbbr);
  const opp = game.teams.find((t) => t.abbr !== teamAbbr);
  if (!mine || !opp) return "-";
  const wl = mine.winner ? "W" : opp.winner ? "L" : "-";
  const vs = mine.home ? `vs ${opp.abbr}` : `at ${opp.abbr}`;
  return `${wl} ${mine.score}-${opp.score} ${vs}`;
}

function takeStat(map: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const v = map[key] ?? map[key.toLowerCase()];
    if (v != null && v !== "") return v;
  }
  return "0";
}

function parseBoxPlayers(summary: {
  boxscore?: {
    players?: Array<{
      team?: { abbreviation?: string };
      statistics?: Array<{
        name?: string;
        abbreviation?: string;
        keys?: string[];
        labels?: string[];
        athletes?: Array<{
          athlete?: { displayName?: string; fullName?: string; id?: string };
          stats?: string[];
        }>;
      }>;
    }>;
  };
}): Array<{ name: string; espnId: string; team: string; category: string; map: Record<string, string> }> {
  const out: Array<{
    name: string;
    espnId: string;
    team: string;
    category: string;
    map: Record<string, string>;
  }> = [];
  for (const side of summary.boxscore?.players || []) {
    const teamAbbr = side.team?.abbreviation || "";
    for (const cat of side.statistics || []) {
      const keys = cat.keys || cat.labels || [];
      for (const row of cat.athletes || []) {
        const name = row.athlete?.displayName || row.athlete?.fullName;
        if (!name) continue;
        const map: Record<string, string> = {};
        (row.stats || []).forEach((val, i) => {
          const k = String(keys[i] || "");
          map[k] = val;
          map[k.toLowerCase()] = val;
        });
        out.push({
          name,
          espnId: String(row.athlete?.id || ""),
          team: teamAbbr,
          category: cat.name || cat.abbreviation || "",
          map,
        });
      }
    }
  }
  return out;
}

function mergePlayer(
  bucket: Record<string, WeekBox>,
  row: { name: string; espnId: string; team: string; category: string; map: Record<string, string> },
  game: ScoreboardGame,
  roster: RosterIndex,
) {
  const id = (row.espnId && roster.byEspnId.get(row.espnId)) || roster.byName.get(normName(row.name));
  if (!id) return;
  const existing = bucket[id] || {
    result: resultLine(game, row.team),
    snaps: 1,
    source: "espn",
    espnId: row.espnId,
    event: game.id,
    ppr: "-",
  };
  const m = row.map;
  const cat = String(row.category || "").toLowerCase();
  if (cat.includes("pass")) {
    const cmp = takeStat(m, ["completions/passingAttempts", "c/att", "comp/att"]);
    const yds = takeStat(m, ["passingYards", "yds"]);
    const td = takeStat(m, ["passingTouchdowns", "td"]);
    const ints = takeStat(m, ["interceptions", "int"]);
    existing.pass = `${cmp || "-"}${yds ? `, ${yds} yds` : ""}${num(td) ? `, ${td} TD` : ""}${
      num(ints) ? `, ${ints} INT` : ""
    }`;
    const parts = String(cmp).split("/");
    existing.ppr = num(existing.ppr) + pprPass(num(yds), num(td), num(ints) || 0);
    void parts;
  }
  if (cat.includes("rush")) {
    const att = takeStat(m, ["rushingAttempts", "car", "att"]);
    const yds = takeStat(m, ["rushingYards", "yds"]);
    const td = takeStat(m, ["rushingTouchdowns", "td"]);
    existing.rush = `${att} att, ${yds} yds${num(td) ? `, ${td} TD` : ""}`;
    existing.ppr = num(existing.ppr) + pprRushRec(num(yds), num(td), 0, 0, 0);
  }
  if (cat.includes("receiv")) {
    const rec = takeStat(m, ["receptions", "rec"]);
    const yds = takeStat(m, ["receivingYards", "yds"]);
    const td = takeStat(m, ["receivingTouchdowns", "td"]);
    const tgt = takeStat(m, ["receivingTargets", "tgts", "targets"]);
    existing.tgt = num(tgt);
    existing.rec = num(rec);
    existing.recYds = num(yds);
    existing.recTD = num(td);
    existing.recLine = `${tgt || rec} tgt, ${rec} rec, ${yds} yds, ${td} TD`;
    existing.ppr = num(existing.ppr) + pprRushRec(0, 0, num(rec), num(yds), num(td));
  }
  if (cat.includes("defen") || cat.includes("tackle")) {
    const tot = takeStat(m, ["totalTackles", "tot", "tackles"]);
    const sacks = takeStat(m, ["sacks", "sack"]);
    const pd = takeStat(m, ["passesDefended", "pd", "pdef"]);
    const tfl = takeStat(m, ["tacklesForLoss", "tfl"]);
    const ints = takeStat(m, ["interceptions", "int"]);
    const bits: string[] = [];
    if (num(tot)) bits.push(countNoun(num(tot), "tackle"));
    if (num(sacks)) bits.push(countNoun(num(sacks), "sack"));
    if (num(tfl)) bits.push(`${tfl} TFL`);
    if (num(pd)) bits.push(`${pd} PD`);
    if (num(ints)) bits.push(`${ints} INT`);
    existing.def = bits.join(", ") || existing.def || "played";
    existing.tackles = num(tot);
    existing.sacks = num(sacks);
    existing.tfl = num(tfl);
    existing.pd = num(pd);
    existing.defInt = num(ints);
  }
  if (cat.includes("intercept")) {
    const ints = takeStat(m, ["interceptions", "int"]);
    if (num(ints)) {
      const bits = (existing.def && existing.def !== "played" ? existing.def.split(", ") : []).filter(Boolean);
      bits.push(`${ints} INT`);
      existing.def = bits.join(", ");
      existing.defInt = num(ints);
    }
  }
  if (cat.includes("kick") && !cat.includes("return") && !cat.includes("off")) {
    const fg = takeStat(m, ["madeFieldGoals/fieldGoalAttempts", "fg", "fgm/fga"]);
    const xp = takeStat(m, ["madeExtraPoints/extraPointAttempts", "xp", "xpm/xpa"]);
    const long = takeStat(m, ["longFieldGoalMade", "long", "lng"]);
    const fgParts = String(fg).includes("/") ? String(fg).split("/") : ["", ""];
    existing.fgMade = num(fgParts[0]);
    existing.fgAtt = num(fgParts[1]);
    const xpParts = String(xp).includes("/") ? String(xp).split("/") : ["", ""];
    existing.xpMade = num(xpParts[0]);
    existing.xpAtt = num(xpParts[1]);
    const bits = [`${existing.fgMade}/${existing.fgAtt} FG`, `${existing.xpMade}/${existing.xpAtt} XP`];
    if (num(long)) bits.push(`lng ${long}`);
    existing.kick = bits.join(", ");
  }
  if (cat.includes("punt") && !cat.includes("return")) {
    const punts = takeStat(m, ["punts", "punt"]);
    const yds = takeStat(m, ["puntingYards", "puntingYds", "grossPuntingYards", "yds"]);
    const avg = takeStat(m, ["grossAvgPuntYards", "avg", "puntingAverage"]);
    const in20 = takeStat(m, ["puntsInside20", "in20", "inside20"]);
    const long = takeStat(m, ["longPunt", "long", "lng"]);
    const tb = takeStat(m, ["touchbacks", "tb"]);
    const bits: string[] = [];
    if (num(punts) && num(yds)) bits.push(`${punts} punts, ${yds} yds`);
    else if (num(punts)) bits.push(`${punts} punts`);
    else if (num(yds)) bits.push(`${yds} yds`);
    if (num(avg)) bits.push(`${avg} avg`);
    if (num(in20)) bits.push(`${in20} in 20`);
    if (num(long)) bits.push(`lng ${long}`);
    if (num(tb)) bits.push(`${tb} TB`);
    if (bits.length) existing.punt = bits.join(", ");
  }
  if (cat.includes("return")) {
    const kr = takeStat(m, ["kickReturns", "kr", "kickReturn"]);
    const kry = takeStat(m, ["kickReturnYards", "kickReturnYds", "yds"]);
    const pr = takeStat(m, ["puntReturns", "pr", "puntReturn"]);
    const pry = takeStat(m, ["puntReturnYards", "puntReturnYds"]);
    const bits: string[] = [];
    if (num(kr) && num(kry)) bits.push(`${kr} KR, ${kry} yds`);
    else if (num(kr)) bits.push(`${kr} KR`);
    else if (num(kry)) bits.push(`${kry} KR yds`);
    if (num(pr) && num(pry)) bits.push(`${pr} PR, ${pry} yds`);
    else if (num(pr)) bits.push(`${pr} PR`);
    else if (num(pry)) bits.push(`${pry} PR yds`);
    if (bits.length) existing.ret = bits.join(", ");
  }
  bucket[id] = existing;
}

export const buildEspnWeek = cache(async function buildEspnWeek(week: number, players: Player[]): Promise<EspnWeekPayload> {
  const roster = buildRosterIndex(players);
  const current = await getCurrentWeekInfo();
  const board = await fetchScoreboard(week);
  if (!board.ok) {
    throw new Error(`scoreboard ${board.status}`);
  }
  const bucket: Record<string, WeekBox> = {};
  const missed: string[] = [];
  const revalidate = espnRevalidate(week, current.week || week);
  const summaries = await Promise.all(
    board.games.map(async (g) => {
      try {
        const res = await espnFetch(`${ESPN_SUMMARY}?event=${g.id}`, revalidate, `espn-event-${g.id}`);
        if (!res.ok) {
          missed.push(g.id);
          return { game: g, summary: null };
        }
        return { game: g, summary: (await res.json()) as Parameters<typeof parseBoxPlayers>[0] };
      } catch {
        missed.push(g.id);
        return { game: g, summary: null };
      }
    }),
  );
  for (const row of summaries) {
    if (!row.summary) continue;
    for (const playerRow of parseBoxPlayers(row.summary)) {
      mergePlayer(bucket, playerRow, row.game, roster);
    }
  }
  for (const id of Object.keys(bucket)) {
    if (typeof bucket[id].ppr === "number") {
      bucket[id].ppr = +num(bucket[id].ppr).toFixed(1);
    }
  }
  const allFinal = board.games.length > 0 && board.games.every((g) => g.status === "STATUS_FINAL");
  return {
    week,
    season: board.season,
    pulledAt: new Date().toISOString(),
    games: board.games.length,
    matched: Object.keys(bucket).length,
    missedGames: missed,
    status: allFinal ? "final" : "provisional",
    players: bucket,
  };
});
