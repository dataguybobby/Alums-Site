import fs from "node:fs";
import path from "node:path";
import historyJson from "@/data/players-history.json";
import { getDeskBySchool } from "./desks";
import { allPlayers, getPlayer, playersForSchool } from "./players";
import { seasonBoardBoxes, type WeekRow } from "./season";
import { HISTORY_START_YEAR, SEASON_YEAR } from "./site";
import { canonicalTeam } from "./teams";
import { DESK_SLUGS, type DeskSlug, type Player, type WeekBox, type WeekFile } from "./types";
import { getStaticWeek, staticWeekNumbers } from "./weeks";

export type HistorySeason = {
  year: number;
  teams: string[];
  pos: string;
  status: string;
};

export type HistoryPlayer = {
  id: string;
  name: string;
  school: string;
  collegeName?: string;
  current: boolean;
  gsisId?: string;
  espnId?: string;
  pfrId?: string;
  seasons: HistorySeason[];
};

const historyFile = historyJson as { players: HistoryPlayer[] };

export const PAST_YEARS: number[] = Array.from(
  { length: SEASON_YEAR - HISTORY_START_YEAR },
  (_, i) => HISTORY_START_YEAR + i,
);

export const ALL_YEARS: number[] = [...PAST_YEARS, SEASON_YEAR];

let historyById: Map<string, HistoryPlayer> | null = null;
const pastWeekCache = new Map<number, WeekFile[]>();

function historyIndex(): Map<string, HistoryPlayer> {
  if (!historyById) {
    historyById = new Map(historyFile.players.map((player) => [player.id, player]));
  }
  return historyById;
}

export function allHistoryPlayers(): HistoryPlayer[] {
  return historyFile.players;
}

export function getHistoryPlayer(id: string): HistoryPlayer | undefined {
  return historyIndex().get(id);
}

/** Last regular-season team on file — same code the former-player bio uses. */
export function lastTeamOnFile(id: string): { year: number; team: string } | undefined {
  const last = getHistoryPlayer(id)?.seasons.at(-1);
  if (!last) return undefined;
  const team = last.teams[last.teams.length - 1] || "";
  if (!team) return undefined;
  return { year: last.year, team };
}

export function parseSeasonYear(raw: string): number | null {
  const year = Number(raw);
  if (!Number.isInteger(year) || year < HISTORY_START_YEAR || year > SEASON_YEAR) return null;
  return year;
}

export function isPastSeason(year: number): boolean {
  return year >= HISTORY_START_YEAR && year < SEASON_YEAR;
}

function rosterFromStatus(status: string): string {
  const code = (status || "").toUpperCase();
  if (code === "DEV") return "practice";
  if (code === "RES" || code === "INA" || code === "IR" || code === "PUP" || code === "SUS") return "ir";
  return "active";
}

function seasonFor(hist: HistoryPlayer, year?: number): HistorySeason | undefined {
  if (year != null) return hist.seasons.find((row) => row.year === year);
  return hist.seasons[hist.seasons.length - 1];
}

export function historyAsPlayer(hist: HistoryPlayer, year?: number): Player {
  const current = getPlayer(hist.id);
  const season = seasonFor(hist, year);
  const team = season?.teams[0] || current?.team || "";
  const former = !current && !hist.current;
  const viewingPast = year != null && year !== SEASON_YEAR;
  return {
    id: hist.id,
    name: current?.name || hist.name,
    pos: season?.pos || current?.pos || "",
    team: canonicalTeam(team) || team,
    teamName: current && !viewingPast ? current.teamName : "",
    league: "NFL",
    school: hist.school,
    years: current?.years ?? null,
    draft: current?.draft || "",
    yearsAtSchool: current?.yearsAtSchool || "",
    status: viewingPast || !former ? season?.status || current?.status || "" : "Former",
    jersey: current?.jersey ?? "",
    featured: current?.featured ?? false,
    fantasyRelevant: current?.fantasyRelevant ?? false,
    roster: former && !viewingPast ? "former" : rosterFromStatus(season?.status || ""),
    statusLabel: former && !viewingPast ? "No longer on an NFL roster" : season?.status || current?.statusLabel || "",
    bio: current?.bio || "",
    espnIds: current?.espnIds?.length ? current.espnIds : hist.espnId ? [hist.espnId] : [],
    gsisId: hist.gsisId || current?.gsisId,
    season: current?.season || {},
    fantasy: current?.fantasy || {},
  };
}

export function getAnyPlayer(id: string): Player | undefined {
  const current = getPlayer(id);
  if (current) return current;
  const hist = getHistoryPlayer(id);
  return hist ? historyAsPlayer(hist) : undefined;
}

export function isFormerPlayer(player: Player): boolean {
  return player.roster === "former";
}

export function playersForSchoolSeason(schoolId: string, year: number): Player[] {
  if (year === SEASON_YEAR) return playersForSchool(schoolId);
  return allHistoryPlayers()
    .filter((player) => player.school === schoolId && player.seasons.some((row) => row.year === year))
    .map((player) => historyAsPlayer(player, year));
}

export function careerYearsFor(playerId: string): number[] {
  const years = new Set<number>();
  const hist = getHistoryPlayer(playerId);
  hist?.seasons.forEach((row) => years.add(row.year));
  const current = getPlayer(playerId);
  if (current && (current.league || "NFL") !== "CFL") years.add(SEASON_YEAR);
  return [...years].sort((a, b) => b - a);
}

export function loadPastSeasonWeeks(year: number): WeekFile[] {
  const cached = pastWeekCache.get(year);
  if (cached) return cached;
  const dir = path.join(process.cwd(), "data", "weeks", String(year));
  if (!fs.existsSync(dir)) return [];
  const weeks = fs
    .readdirSync(dir)
    .filter((name) => /^\d{2}\.json$/.test(name))
    .map((name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")) as WeekFile)
    .sort((a, b) => a.week - b.week);
  pastWeekCache.set(year, weeks);
  return weeks;
}

export function seasonWeekNumbers(year: number): number[] {
  if (year === SEASON_YEAR) return staticWeekNumbers();
  return loadPastSeasonWeeks(year).map((week) => week.week);
}

export function getSeasonWeek(year: number, week: number): WeekFile | undefined {
  if (year === SEASON_YEAR) return getStaticWeek(week);
  return loadPastSeasonWeeks(year).find((file) => file.week === week);
}

export function seasonBoxes(year: number, week: number): Record<string, WeekBox> {
  return getSeasonWeek(year, week)?.players || {};
}

export function seasonToDateBoxes(year: number): Record<string, WeekBox> {
  return seasonBoardBoxes(seasonWeekNumbers(year).map((week) => seasonBoxes(year, week)));
}

export function playerSeasonRows(playerId: string, year: number): WeekRow[] {
  return seasonWeekNumbers(year).map((week) => ({
    week,
    box: getSeasonWeek(year, week)?.players[playerId],
  }));
}

export function latestSeasonWeek(year: number): number {
  const weeks = seasonWeekNumbers(year);
  return weeks.length ? weeks[weeks.length - 1] : 1;
}

export function deskSeasonCounts(players: Player[]) {
  const nfl = players.filter((player) => (player.league || "NFL") !== "CFL");
  return {
    active: nfl.filter((player) => player.roster === "active").length,
    practice: nfl.filter((player) => player.roster === "practice").length,
    reserve: nfl.filter((player) => player.roster === "ir" || player.roster === "pup").length,
    total: nfl.length,
  };
}

export function allPlayerPageParams(): Array<{ desk: string; id: string }> {
  const seen = new Set<string>();
  const out: Array<{ desk: string; id: string }> = [];
  function add(school: string, id: string) {
    const desk = getDeskBySchool(school);
    if (!desk) return;
    const key = `${desk.slug}:${id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ desk: desk.slug, id });
  }
  for (const player of allPlayers) add(player.school, player.id);
  for (const player of allHistoryPlayers()) add(player.school, player.id);
  return out;
}

export function allPlayerYearParams(): Array<{ desk: string; id: string; year: string }> {
  const out: Array<{ desk: string; id: string; year: string }> = [];
  for (const player of allHistoryPlayers()) {
    const desk = getDeskBySchool(player.school);
    if (!desk) continue;
    for (const season of player.seasons) {
      if (season.year === SEASON_YEAR) continue;
      out.push({ desk: desk.slug, id: player.id, year: String(season.year) });
    }
  }
  return out;
}

export function allSeasonParams(): Array<{ desk: DeskSlug; year: string }> {
  return DESK_SLUGS.flatMap((desk) => PAST_YEARS.map((year) => ({ desk, year: String(year) })));
}

export function allSeasonWeekParams(): Array<{ desk: DeskSlug; year: string; n: string }> {
  return allSeasonParams().flatMap(({ desk, year }) =>
    seasonWeekNumbers(Number(year)).map((week) => ({ desk, year, n: String(week) })),
  );
}
