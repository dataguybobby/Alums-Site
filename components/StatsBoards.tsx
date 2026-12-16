"use client";

import { useMemo, useState, type ReactNode } from "react";
// week switching is server-driven via weekHref links
import Link from "next/link";
import { avg, parseBox, pct, pprCell, statLine } from "@/lib/format";
import { deskHref, playerHref } from "@/lib/desks";
import { dash, hasSnap, isDef, pprValue } from "@/lib/scoring";
import type { DeskSlug, Player, WeekBox } from "@/lib/types";

const POS = [
  ["all", "All"],
  ["QB", "QB"],
  ["RB", "RB"],
  ["WR", "WR"],
  ["TE", "TE"],
  ["DEF", "Defense"],
  ["ST", "ST"],
] as const;

type Props = {
  players: Player[];
  boxes: Record<string, WeekBox>;
  weeks: number[];
  selectedWeek: number;
  deskSlug: DeskSlug;
};

function posMatch(p: Player, filter: string, box: WeekBox | undefined): boolean {
  if (filter === "all") return true;
  if (filter === "DEF") return isDef(p.pos);
  if (filter === "ST") return p.pos === "K" || !!box?.st || !!box?.ret;
  if (filter === "CFL") return (p.league || "NFL") === "CFL";
  return p.pos === filter;
}

function Table({
  title,
  heads,
  rows,
}: {
  title: string;
  heads: string[];
  rows: ReactNode;
}) {
  return (
    <div className="stat-block">
      <h3>{title}</h3>
      <div className="table-wrap">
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
          <tbody>{rows}</tbody>
        </table>
      </div>
    </div>
  );
}

export function StatsBoards({ players, boxes, weeks, selectedWeek, deskSlug }: Props) {
  const week = selectedWeek;
  const [filter, setFilter] = useState<(typeof POS)[number][0]>("all");
  const next = week + 1;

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

  return (
    <>
      <div className="filters week-filters" role="group" aria-label="Select week">
        {weeks.map((n) => (
          <Link
            key={n}
            href={`${deskHref(deskSlug, "stats")}?week=${n}`}
            scroll={false}
            className={`filter${n === week ? " active" : ""}`}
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
        title={`Week ${week} board`}
        heads={["Rank", "Player", "Pos", "Pro team", "Result", "Line", "PPR", `Wk ${next} proj`]}
        rows={sorted.map((p, i) => (
          <tr key={p.id}>
            <td>{i + 1}</td>
            <td>
              <Link href={playerHref(deskSlug, p.id)}>{p.name}</Link>
            </td>
            <td>{p.pos}</td>
            <td>{p.team}</td>
            <td>{boxes[p.id]?.result || "—"}</td>
            <td>{statLine(p, boxes[p.id])}</td>
            <td>{pprCell(p, boxes[p.id])}</td>
            <td>{isDef(p.pos) ? "—" : p.fantasy?.proj ?? "—"}</td>
          </tr>
        ))}
      />
      <Table
        title="Passing"
        heads={["Player", "Pos", "Team", "GP", "CMP", "ATT", "CMP%", "YDS", "AVG", "TD", "INT", "PPR", `Wk ${next} proj`]}
        rows={sorted
          .filter((p) => p.pos === "QB")
          .map((p) => {
            const b = parseBox(boxes[p.id], p.pos);
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>1</td>
                <td>{dash(b.cmp)}</td>
                <td>{dash(b.att)}</td>
                <td>{pct(b.cmp, b.att)}</td>
                <td>{dash(b.pyds)}</td>
                <td>{avg(b.pyds, b.att)}</td>
                <td>{dash(b.ptd)}</td>
                <td>{dash(b.pint)}</td>
                <td>{pprCell(p, boxes[p.id])}</td>
                <td>{p.fantasy?.proj ?? "—"}</td>
              </tr>
            );
          })}
      />
      <Table
        title="Rushing"
        heads={["Player", "Pos", "Team", "GP", "ATT", "YDS", "AVG", "TD", "PPR", `Wk ${next} proj`]}
        rows={sorted
          .filter((p) => {
            const b = parseBox(boxes[p.id], p.pos);
            return p.pos === "RB" || (p.pos === "QB" && b.ratt !== "—");
          })
          .map((p) => {
            const b = parseBox(boxes[p.id], p.pos);
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>1</td>
                <td>{dash(b.ratt)}</td>
                <td>{dash(b.ryds)}</td>
                <td>{avg(b.ryds, b.ratt)}</td>
                <td>{dash(b.rtd)}</td>
                <td>{pprCell(p, boxes[p.id])}</td>
                <td>{isDef(p.pos) ? "—" : p.fantasy?.proj ?? "—"}</td>
              </tr>
            );
          })}
      />
      <Table
        title="Receiving"
        heads={["Player", "Pos", "Team", "GP", "TGT", "REC", "YDS", "TD", "PPR", `Wk ${next} proj`]}
        rows={sorted
          .filter((p) => p.pos === "WR" || p.pos === "TE")
          .map((p) => {
            const w = boxes[p.id];
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>1</td>
                <td>{dash(w?.tgt)}</td>
                <td>{dash(w?.rec)}</td>
                <td>{dash(w?.recYds)}</td>
                <td>{dash(w?.recTD)}</td>
                <td>{pprCell(p, boxes[p.id])}</td>
                <td>{p.fantasy?.proj ?? "—"}</td>
              </tr>
            );
          })}
      />
      <Table
        title="Defense"
        heads={["Player", "Pos", "Team", "Result", "Line", "Tackles", "Sacks", "PPR"]}
        rows={sorted
          .filter((p) => isDef(p.pos))
          .map((p) => {
            const w = boxes[p.id];
            return (
              <tr key={p.id}>
                {nameCells(p)}
                <td>{w?.result || "—"}</td>
                <td>{statLine(p, w)}</td>
                <td>{dash(w?.tackles)}</td>
                <td>{dash(w?.sacks)}</td>
                <td>{pprCell(p, w)}</td>
              </tr>
            );
          })}
      />
      <p className="footnote">
        Projected PPR is next week&apos;s number (Week {next}). * Defense PPR uses the NFL club
        result, not individual IDP scoring. Blank lines mean no cited box score yet.
      </p>
    </>
  );
}
