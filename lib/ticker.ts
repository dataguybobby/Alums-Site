import { tickerItem, type TickerItem } from "./format";
import { allPlayers, playersForSchool } from "./players";
import type { Desk, WeekBox } from "./types";

export { TICKER_PX_PER_SEC, tickerDurationSeconds } from "./ticker-speed";

export function deskTickerItems(desk: Desk, boxes: Record<string, WeekBox>): TickerItem[] {
  return playersForSchool(desk.id)
    .filter((p) => p.featured || boxes[p.id])
    .map((p) => tickerItem(p, boxes[p.id]));
}

export function networkTickerItems(boxes: Record<string, WeekBox>): TickerItem[] {
  return allPlayers.filter((p) => p.featured).map((p) => tickerItem(p, boxes[p.id]));
}
