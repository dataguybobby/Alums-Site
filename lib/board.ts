import { desks } from "./desks";
import { hasSnap, isDef, isSkill, pprValue } from "./scoring";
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
  return players.filter((p) => (p.league || "NFL") !== "CFL" && hasSnap(boxes[p.id]));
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

export { schoolName };
