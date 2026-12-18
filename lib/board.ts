import { desks } from "./desks";
import { countNoun } from "./grammar";
import { isDef, isSkill, pprValue } from "./scoring";
import { weekPlayed } from "./season";
import { playerHref, schoolName } from "./desks";
import type { Desk, DeskSlug, Player, SkillPosition, WeekBox } from "./types";
import { SKILL_POSITIONS } from "./types";

export type RankedSchool = Desk & {
  total: number;
  top: Array<{ pos: string; player: Player | null; ppr: number | null }>;
};

export function skillPool(players: Player[]): Player[] {
  return players.filter((p) => (p.league || "NFL") !== "CFL" && isSkill(p.pos));
}

export function bestByPosForSchool(
  players: Player[],
  schoolId: string,
  boxes: Record<string, WeekBox>,
): Array<{ pos: string; player: Player | null; ppr: number | null }> {
  const pool = skillPool(players).filter((p) => (p.school || "oregon") === schoolId);
  return SKILL_POSITIONS.map((pos) => {
    const rows = pool
      .filter((p) => p.pos === pos)
      .slice()
      .sort((a, b) => pprValue(boxes[b.id]) - pprValue(boxes[a.id]));
    const player = rows[0] || null;
    return { pos, player, ppr: player ? pprValue(boxes[player.id]) : null };
  });
}

export function cupStandings(players: Player[], boxes: Record<string, WeekBox>): RankedSchool[] {
  return desks
    .map((s) => {
      const top = bestByPosForSchool(players, s.id, boxes);
      const total = Math.round(top.reduce((sum, row) => sum + (row.ppr || 0), 0) * 10) / 10;
      return { ...s, total, top };
    })
    .sort((a, b) => b.total - a.total);
}

export function bestAtPos(
  players: Player[],
  boxes: Record<string, WeekBox>,
  pos: SkillPosition,
): Player[] {
  const bySchool: Record<string, Player> = {};
  for (const p of skillPool(players).filter((x) => x.pos === pos)) {
    const sid = p.school || "oregon";
    if (!bySchool[sid] || pprValue(boxes[p.id]) > pprValue(boxes[bySchool[sid].id])) {
      bySchool[sid] = p;
    }
  }
  return Object.values(bySchool).sort((a, b) => pprValue(boxes[b.id]) - pprValue(boxes[a.id]));
}

export function sundayKings(players: Player[], boxes: Record<string, WeekBox>, n = 10): Player[] {
  return skillPool(players)
    .slice()
    .sort((a, b) => pprValue(boxes[b.id]) - pprValue(boxes[a.id]))
    .slice(0, n);
}

export function snappedPlayers(players: Player[], boxes: Record<string, WeekBox>): Player[] {
  return players.filter((p) => (p.league || "NFL") !== "CFL" && weekPlayed(boxes[p.id]));
}

export function rankPerformers(players: Player[], boxes: Record<string, WeekBox>): Player[] {
  return snappedPlayers(players, boxes)
    .slice()
    .sort((a, b) => {
      const av = isDef(a.pos) ? 0 : pprValue(boxes[a.id]);
      const bv = isDef(b.pos) ? 0 : pprValue(boxes[b.id]);
      return bv - av;
    });
}

export function playerPath(player: Player): string {
  const desk = desks.find((d) => d.id === player.school);
  const slug = (desk?.slug || "producks") as DeskSlug;
  return playerHref(slug, player.id);
}

export function deskWeekSummary(
  schoolName: string,
  week: number,
  players: Player[],
  boxes: Record<string, WeekBox>,
): string {
  const snapped = snappedPlayers(players, boxes);
  if (!snapped.length) {
    return `In Week ${week}, no ${schoolName} alumni recorded a snap in the stored boxes.`;
  }
  const skill = snapped.filter((p) => !isDef(p.pos));
  const total = Math.round(skill.reduce((sum, p) => sum + pprValue(boxes[p.id]), 0) * 10) / 10;
  const leader = skill.slice().sort((a, b) => pprValue(boxes[b.id]) - pprValue(boxes[a.id]))[0];
  const leaderPpr = leader ? pprValue(boxes[leader.id]) : 0;
  let line = `In Week ${week}, ${schoolName} alumni combined for ${total} PPR across ${snapped.length} players with a snap`;
  if (leader && leaderPpr) {
    line += `, led by ${leader.name} (${leaderPpr} PPR)`;
  }
  return `${line}.`;
}

export function deskSeasonSummary(
  schoolName: string,
  year: number,
  inProgress: boolean,
  players: Player[],
  boxes: Record<string, WeekBox>,
): string {
  const snapped = snappedPlayers(players, boxes);
  const label = inProgress ? `${year} so far` : String(year);
  if (!snapped.length) {
    return `In ${label}, no ${schoolName} alumni recorded a snap in the stored boxes.`;
  }
  const skill = snapped.filter((p) => !isDef(p.pos) && isSkill(p.pos));
  const total = Math.round(skill.reduce((sum, p) => sum + pprValue(boxes[p.id]), 0) * 10) / 10;
  const leader = skill.slice().sort((a, b) => pprValue(boxes[b.id]) - pprValue(boxes[a.id]))[0];
  const leaderPpr = leader ? pprValue(boxes[leader.id]) : 0;
  let line = `In ${label}, ${schoolName} alumni combined for ${total} PPR across ${snapped.length} players with a snap`;
  if (leader && leaderPpr) {
    line += `, led by ${leader.name} (${leaderPpr} PPR)`;
  }
  return `${line}.`;
}

export function playerSeasonSummary(
  player: Player,
  weekRows: Array<{ week: number; box: WeekBox | undefined }>,
): string {
  const played = weekRows.filter((row) => weekPlayed(row.box));
  const games = played.length;
  if (!games) {
    return `${player.name} has no stored snap in the ${weekRows.length} week boxes on file.`;
  }
  const ppr = Math.round(played.reduce((sum, row) => sum + pprValue(row.box), 0) * 10) / 10;
  const bits = [`${player.name} has ${countNoun(games, "stored game")}`];
  if (!isDef(player.pos) && isSkill(player.pos)) {
    bits.push(`${ppr} PPR`);
  }
  const last = played[played.length - 1];
  if (last?.box?.result && last.box.result !== "—" && last.box.result !== "-") {
    bits.push(`latest result ${last.box.result}`);
  }
  return `${bits.join(", ")}.`;
}

export { schoolName };
