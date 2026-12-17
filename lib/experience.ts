import { SEASON_YEAR } from "./site";
import type { Player } from "./types";

export function experienceYears(player: Player): number | null {
  if (player.years == null) return null;
  const draftYear = Number(String(player.draft || "").match(/20\d{2}/)?.[0]);
  if (draftYear === SEASON_YEAR) return Math.max(player.years, 1);
  return player.years;
}
