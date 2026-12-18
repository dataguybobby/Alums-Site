"use client";

import { useMemo, useState, type ReactNode } from "react";
// week switching is server-driven via weekHref links
import Link from "next/link";
import { avg, parseBox, pct, pprCell, stStatLine, statLine } from "@/lib/format";
import { deskHref, playerHref } from "@/lib/desks";
import { dash, hasSnap, isDef, isOl, isSt, pprValue } from "@/lib/scoring";
import type { DeskSlug, Player, WeekBox } from "@/lib/types";

const POS = [
  ["all", "All"],
  ["QB", "QB"],
  ["RB", "RB"],
  ["WR", "WR"],
  ["TE", "TE"],
  ["DEF", "Defense"],
  ["OL", "OL"],
  ["ST", "ST"],
] as const;

type Props = {
  players: Player[];
  boxes: Record<string, WeekBox>;
  weeks: number[];
  selectedWeek: number;
  deskSlug: DeskSlug;
  statsHref?: string;
  seasonHref?: string;
  seasonSelected?: boolean;
  seasonLabel?: string;
  boardTitle?: string;
};

function posMatch(p: Player, filter: string, box: WeekBox | undefined): boolean {
  if (filter === "all") return true;
  if (filter === "DEF") return isDef(p.pos);
  if (filter === "OL") return isOl(p.pos);
  if (filter === "ST") return isSt(p.pos) || !!box?.st || !!box?.ret || !!box?.kick || !!box?.punt;
  if (filter === "CFL") return (p.league || "NFL") === "CFL";
  return p.pos === filter;
}

function Table({
  title,
  heads,
  rows,
  empty,
}: {
  title: string;
  heads: string[];
  rows: ReactNode;
  empty?: ReactNode;
}) {
  return (
    <div className="stat-block">
      <h3>{title}</h3>
      <div className={`table-wrap${empty ? " table-wrap-empty" : ""}`}>
        <table className="box-grid">
          <thead>
            <tr>
              {heads.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {empty ? (
              <tr>
                <td colSpan={heads.length} className="empty-board">
                  {empty}
                </td>
              </tr>
            ) : (
              rows
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatsBoards({
  players,
  boxes,
  weeks,
  selectedWeek,
  deskSlug,
  statsHref,
  seasonHref,
  seasonSelected = false,
  seasonLabel = "Season so far",
  boardTitle,
}: Props) {
  const week = selectedWeek;
  const [filter, setFilter] = useState<(typeof POS)[number][0]>("all");

  const nfl = useMemo(() => {
    return players.filter((p) => {
      const box = boxes[p.id];
      return (p.league || "NFL") !== "CFL" && posMatch(p, filter, box);
    });
  }, [players, boxes, filter]);

  const snapped = nfl.filter((p) => hasSnap(boxes[p.id]));

  const sorted = snapped.slice().sort((a, b) => {
    const av = isDef(a.pos) ? 0 : pprValue(boxes[a.id]);
    const bv = isDef(b.pos) ? 0 : pprValue(boxes[b.id]);
    return bv - av;
  });

  function nameCells(p: Player) {
    return (
      <>
        <td>
          <Link href={playerHref(deskSlug, p.id)}>{p.name}</Link>
        </td>
        <td>{p.pos}</td>
        <td>{p.team}</td>
      </>
    );
  }

  const passing = sorted.filter((p) => p.pos === "QB");
  const rushing = sorted.filter((p) => {
    const b = parseBox(boxes[p.id], p.pos);
    return p.pos === "RB" || (p.pos === "QB" && b.ratt !== "—");
  });
  const receiving = sorted.filter((p) => p.pos === "WR" || p.pos === "TE");
  const defense = sorted.filter((p) => isDef(p.pos));
  const line = sorted.filter((p) => isOl(p.pos));
  const special = sorted.filter(
    (p) => isSt(p.pos) || boxes[p.id]?.kick || boxes[p.id]?.punt || boxes[p.id]?.ret || boxes[p.id]?.st,
  );
  const stOnly = filter === "ST";
  const boardEmpty =
    !sorted.length ? (
      <>
        {seasonSelected
          ? `No ${filter === "all" ? "players" : `${filter} players`} have a stored box for the season so far.`
          : `No ${filter === "all" ? "players" : `${filter} players`} have a played box in Week ${week} yet.`}
        {!seasonSelected && seasonHref ? (
          <>
            {" "}
            <Link href={seasonHref}>Open Season so far</Link> for totals through the last completed week.
          </>
        ) : null}
      </>
    ) : null;

  return (
    <>
      <div className="filters week-filters" role="group" aria-label="Select week or season">
        {seasonHref ? (
          <Link
            href={seasonHref}
            scroll={false}
            className={`filter${seasonSelected ? " active" : ""}`}
            aria-current={seasonSelected ? "true" : undefined}
          >
            {seasonLabel}
          </Link>
        ) : null}
        {weeks.map((n) => (
          <Link
            key={n}
            href={`${statsHref || deskHref(deskSlug, "stats")}?week=${n}`}
            scroll={false}
            className={`filter${!seasonSelected && n === week ? " active" : ""}`}
          >
            Week {n}
          </Link>
        ))}
      </div>
      <div className="filters" id="pos-filters" role="group" aria-label="Filter by position">
        {POS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`filter${filter === key ? " active" : ""}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <Table
        title={boardTitle || `Week ${week} board`}
        heads={["Rank", "Player", "Pos", "Pro team", "Result", "Line", "PPR"]}
        empty={boardEmpty}
        rows={sorted.map((p, i) => (
          <tr key={p.id}>
            <th scope="row">{i + 1}</th>
            <td>
              <Link href={playerHref(deskSlug, p.id)}>{p.name}</Link>
            </td>
            <td>{p.pos}</td>
            <td>{p.team}</td>
            <td>{boxes[p.id]?.result || "—"}</td>
            <td>{stOnly ? stStatLine(boxes[p.id]) : statLine(p, boxes[p.id])}</td>
            <td>{pprCell(p, boxes[p.id])}</td>
          </tr>
        ))}
      />
      {!stOnly && passing.length ? (
      <Table
        title="Passing"
        heads={["Player", "Pos", "Team", "CMP", "ATT", "CMP%", "YDS", "AVG", "TD", "INT", "PPR"]}
        rows={passing
          .map((p) => {
            const b = parseBox(boxes[p.id], p.pos);
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{dash(b.cmp)}</td>
                <td>{dash(b.att)}</td>
                <td>{pct(b.cmp, b.att)}</td>
                <td>{dash(b.pyds)}</td>
                <td>{avg(b.pyds, b.att)}</td>
                <td>{dash(b.ptd)}</td>
                <td>{dash(b.pint)}</td>
                <td>{pprCell(p, boxes[p.id])}</td>
              </tr>
            );
          })}
      />
      ) : null}
      {!stOnly && rushing.length ? (
      <Table
        title="Rushing"
        heads={["Player", "Pos", "Team", "ATT", "YDS", "AVG", "TD", "PPR"]}
        rows={rushing
          .map((p) => {
            const b = parseBox(boxes[p.id], p.pos);
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{dash(b.ratt)}</td>
                <td>{dash(b.ryds)}</td>
                <td>{avg(b.ryds, b.ratt)}</td>
                <td>{dash(b.rtd)}</td>
                <td>{pprCell(p, boxes[p.id])}</td>
              </tr>
            );
          })}
      />
      ) : null}
      {!stOnly && receiving.length ? (
      <Table
        title="Receiving"
        heads={["Player", "Pos", "Team", "TGT", "REC", "YDS", "TD", "PPR"]}
        rows={receiving
          .map((p) => {
            const w = boxes[p.id];
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{dash(w?.tgt)}</td>
                <td>{dash(w?.rec)}</td>
                <td>{dash(w?.recYds)}</td>
                <td>{dash(w?.recTD)}</td>
                <td>{pprCell(p, boxes[p.id])}</td>
              </tr>
            );
          })}
      />
      ) : null}
      {!stOnly && defense.length ? (
      <Table
        title="Defense"
        heads={["Player", "Pos", "Team", "Result", "Line", "Tackles", "Sacks", "TFL", "PD", "INT", "FF"]}
        rows={defense
          .map((p) => {
            const w = boxes[p.id];
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{w?.result || "—"}</td>
                <td>{statLine(p, w)}</td>
                <td>{dash(w?.tackles)}</td>
                <td>{dash(w?.sacks)}</td>
                <td>{dash(w?.tfl)}</td>
                <td>{dash(w?.pd)}</td>
                <td>{dash(w?.defInt)}</td>
                <td>{dash(w?.ff)}</td>
              </tr>
            );
          })}
      />
      ) : null}
      {!stOnly && line.length ? (
      <Table
        title="Offensive line"
        heads={["Player", "Pos", "Team", "Result", "Snaps", "Line"]}
        rows={line
          .map((p) => {
            const w = boxes[p.id];
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{w?.result || "—"}</td>
                <td>{dash(w?.snaps)}</td>
                <td>{dash(w?.olLine || (w?.snaps ? `${w.snaps} snaps` : ""))}</td>
              </tr>
            );
          })}
      />
      ) : null}
      {special.length ? (
      <Table
        title="Special teams"
        heads={["Player", "Pos", "Team", "Result", "Kick", "Punt", "Returns", "ST snaps"]}
        rows={special.map((p) => {
            const w = boxes[p.id];
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{w?.result || "—"}</td>
                <td>{dash(w?.kick)}</td>
                <td>{dash(w?.punt)}</td>
                <td>{dash(w?.ret)}</td>
                <td>{dash(w?.st || (isSt(p.pos) ? w?.snaps : ""))}</td>
              </tr>
            );
          })}
      />
      ) : null}
      <p className="footnote">
        PPR is offensive scoring only (reception = 1). Defense and offensive line are not given a PPR
        number. DNP means the club played and this snapshot has no snap or box. BYE is the club bye.
        Blank lines mean no cited box in the snapshot.
      </p>
    </>
  );
}
