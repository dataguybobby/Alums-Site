"use client";

import { useMemo, useState } from "react";
import { PlayerCard } from "./PlayerCard";
import { playerHref } from "@/lib/desks";
import type { DeskSlug, Player, WeekBox } from "@/lib/types";

const GROUPS = ["All", "QB", "RB", "WR", "TE", "OL", "DL", "LB", "DB", "CFL"] as const;

type Props = {
  players: Player[];
  boxes: Record<string, WeekBox>;
  week: number;
  deskSlug: DeskSlug;
  emptyLabel: string;
};

function posMatch(player: Player, pos: string): boolean {
  const lg = player.league || "NFL";
  if (pos === "CFL") return lg === "CFL";
  if (lg === "CFL") return false;
  if (pos === "All") return true;
  if (pos === "OL") return ["OL", "OT", "G", "C", "OG", "OC"].includes(player.pos);
  if (pos === "DB") return ["DB", "CB", "S", "FS", "SS"].includes(player.pos);
  if (pos === "DL") return ["DL", "DE", "DT", "EDGE"].includes(player.pos);
  if (pos === "LB") return ["LB", "OLB", "ILB"].includes(player.pos);
  return player.pos === pos;
}

export function RosterBrowser({ players, boxes, week, deskSlug, emptyLabel }: Props) {
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<(typeof GROUPS)[number]>("All");
  const hasCfl = players.some((p) => (p.league || "NFL") === "CFL");
  const filters = hasCfl ? GROUPS : GROUPS.filter((g) => g !== "CFL");
  const rows = useMemo(() => {
    const query = q.toLowerCase();
    return players.filter((p) => {
      const hitQ =
        !query ||
        `${p.name} ${p.team} ${p.teamName} ${p.pos} ${p.league}`.toLowerCase().includes(query);
      return hitQ && posMatch(p, pos);
    });
  }, [players, q, pos]);

  return (
    <>
      <div className="section-head">
        <div>
          <h2>Players</h2>
          <p id="roster-count">{rows.length} players</p>
        </div>
        <div>
          <label className="sr-only" htmlFor="search">
            Search name, team, position
          </label>
          <input
            className="search"
            id="search"
            type="search"
            placeholder="Search name, team, position"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <div className="filters" id="filters" role="group" aria-label="Filter by position">
        {filters.map((g) => (
          <button
            key={g}
            type="button"
            className={`filter${pos === g ? " active" : ""}`}
            onClick={() => setPos(g)}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="grid-3" id="roster-grid">
        {rows.length ? (
          rows.map((p) => (
            <PlayerCard key={p.id} player={p} href={playerHref(deskSlug, p.id)} week={week} box={boxes[p.id] || {}} />
          ))
        ) : (
          <p className="empty">{emptyLabel}</p>
        )}
      </div>
    </>
  );
}
