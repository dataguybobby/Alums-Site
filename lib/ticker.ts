import { tickerItem, type TickerItem } from "./format";
import { allPlayers, playersForSchool } from "./players";
import { weekPlayed } from "./season";
import type { Desk, Player, WeekBox } from "./types";

export { TICKER_PX_PER_SEC, tickerDurationSeconds } from "./ticker-speed";

export const MIN_TICKER_LINES = 10;

export function mergeTickerBoxes(
  current: Record<string, WeekBox>,
  previous: Record<string, WeekBox>,
): Record<string, WeekBox> {
  return {
    ...previous,
    ...Object.fromEntries(Object.entries(current).filter(([, box]) => weekPlayed(box))),
  };
}

function itemsFor(players: Player[], boxes: Record<string, WeekBox>): TickerItem[] {
  return players.filter((p) => weekPlayed(boxes[p.id])).map((p) => tickerItem(p, boxes[p.id]));
}

export function deskTickerItems(desk: Desk, boxes: Record<string, WeekBox>): TickerItem[] {
  return itemsFor(playersForSchool(desk.id), boxes);
}

export function networkTickerItems(boxes: Record<string, WeekBox>): TickerItem[] {
  const featured = itemsFor(
    allPlayers.filter((p) => p.featured),
    boxes,
  );
  if (featured.length) return featured;
  return itemsFor(allPlayers, boxes).slice(0, 24);
}
