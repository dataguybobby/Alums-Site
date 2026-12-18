import Link from "next/link";
import { playerHref, playerSeasonHref } from "@/lib/desks";
import { isDef, isOl, isSt, stored } from "@/lib/scoring";
import { showsPpr, type SeasonTotals } from "@/lib/season";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug, Player } from "@/lib/types";

export type CareerRow = {
  year: number;
  pos: string;
  team: string;
  totals: SeasonTotals;
  present: CareerFields;
};

export type CareerFields = {
  pass: boolean;
  rush: boolean;
  rec: boolean;
  def: boolean;
  snaps: boolean;
  kick: boolean;
  punt: boolean;
  ret: boolean;
  ppr: boolean;
};

type Props = {
  player: Player;
  deskSlug: DeskSlug;
  rows: CareerRow[];
};

function missingOrZero(value: number, present: boolean): string {
  if (!present) return "";
  return stored(value);
}

function retCell(totals: SeasonTotals, present: CareerFields): string {
  if (!present.ret) return "";
  const bits: string[] = [];
  if (totals.pr) bits.push(`${totals.pr} PR, ${totals.prYds} yds`);
  if (totals.kr) bits.push(`${totals.kr} KR, ${totals.krYds} yds`);
  return bits.join("; ");
}

function careerCells(player: Player, row: CareerRow, showRet: boolean): Array<{ key: string; value: string }> {
  const { totals, present } = row;
  const games = String(totals.games);
  if (player.pos === "QB") {
    return [
      { key: "team", value: row.team },
      { key: "pos", value: row.pos },
      { key: "games", value: games },
      { key: "cmp-att", value: present.pass ? `${totals.cmp}/${totals.att}` : "" },
      { key: "pass-yds", value: missingOrZero(totals.passYds, present.pass) },
      { key: "pass-td", value: missingOrZero(totals.passTd, present.pass) },
      { key: "int", value: missingOrZero(totals.ints, present.pass) },
      { key: "rush-yds", value: missingOrZero(totals.rushYds, present.rush) },
      ...(showRet ? [{ key: "ret", value: retCell(totals, present) }] : []),
      { key: "ppr", value: showsPpr(player) ? missingOrZero(totals.ppr, present.ppr || present.pass) : "" },
    ];
  }
  if (player.pos === "RB" || player.pos === "WR" || player.pos === "TE") {
    return [
      { key: "team", value: row.team },
      { key: "pos", value: row.pos },
      { key: "games", value: games },
      { key: "rush-yds", value: missingOrZero(totals.rushYds, present.rush) },
      { key: "tgt", value: missingOrZero(totals.tgt, present.rec) },
      { key: "rec", value: missingOrZero(totals.rec, present.rec) },
      { key: "rec-yds", value: missingOrZero(totals.recYds, present.rec) },
      { key: "rec-td", value: missingOrZero(totals.recTd, present.rec) },
      ...(showRet ? [{ key: "ret", value: retCell(totals, present) }] : []),
      { key: "ppr", value: showsPpr(player) ? missingOrZero(totals.ppr, present.ppr || present.rec || present.rush) : "" },
    ];
  }
  if (player.pos === "K") {
    return [
      { key: "team", value: row.team },
      { key: "pos", value: row.pos },
      { key: "games", value: games },
      { key: "fg", value: present.kick ? `${totals.fgMade}/${totals.fgAtt}` : "" },
      { key: "xp", value: present.kick ? `${totals.xpMade}/${totals.xpAtt}` : "" },
      { key: "ret", value: retCell(totals, present) },
    ];
  }
  if (isSt(player.pos)) {
    return [
      { key: "team", value: row.team },
      { key: "pos", value: row.pos },
      { key: "games", value: games },
      { key: "punt", value: present.punt ? `${totals.punts} / ${totals.puntYds}` : "" },
      { key: "ret", value: retCell(totals, present) },
      { key: "snaps", value: missingOrZero(totals.stSnaps || totals.snaps, present.snaps) },
    ];
  }
  if (isOl(player.pos)) {
    return [
      { key: "team", value: row.team },
      { key: "pos", value: row.pos },
      { key: "games", value: games },
      { key: "snaps", value: missingOrZero(totals.snaps, present.snaps) },
    ];
  }
  if (isDef(player.pos)) {
    return [
      { key: "team", value: row.team },
      { key: "pos", value: row.pos },
      { key: "games", value: games },
      { key: "tkl", value: missingOrZero(totals.tackles, present.def) },
      { key: "sk", value: missingOrZero(totals.sacks, present.def) },
      { key: "tfl", value: missingOrZero(totals.tfl, present.def) },
      { key: "pd", value: missingOrZero(totals.pd, present.def) },
      { key: "int", value: missingOrZero(totals.defInt, present.def) },
      { key: "ff", value: missingOrZero(totals.ff, present.def) },
      ...(showRet ? [{ key: "ret", value: retCell(totals, present) }] : []),
    ];
  }
  return [
    { key: "team", value: row.team },
    { key: "pos", value: row.pos },
    { key: "games", value: games },
    { key: "snaps", value: missingOrZero(totals.snaps, present.snaps) },
    ...(showRet ? [{ key: "ret", value: retCell(totals, present) }] : []),
  ];
}

function headsFor(player: Player, showRet: boolean): string[] {
  if (player.pos === "QB") {
    return ["Season", "Team", "Pos", "G", "C/A", "Pass yds", "pTD", "INT", "Rush yds", ...(showRet ? ["Returns"] : []), "PPR"];
  }
  if (player.pos === "RB" || player.pos === "WR" || player.pos === "TE") {
    return ["Season", "Team", "Pos", "G", "Rush yds", "Tgt", "Rec", "Rec yds", "Rec TD", ...(showRet ? ["Returns"] : []), "PPR"];
  }
  if (player.pos === "K") return ["Season", "Team", "Pos", "G", "FG", "XP", "Returns"];
  if (isSt(player.pos)) return ["Season", "Team", "Pos", "G", "Punt", "Returns", "Snaps"];
  if (isOl(player.pos)) return ["Season", "Team", "Pos", "G", "Snaps"];
  if (isDef(player.pos)) {
    return ["Season", "Team", "Pos", "G", "Tkl", "Sk", "TFL", "PD", "INT", "FF", ...(showRet ? ["Returns"] : [])];
  }
  return ["Season", "Team", "Pos", "G", "Snaps", ...(showRet ? ["Returns"] : [])];
}

export function fieldsPresent(rows: Array<{ box?: { pass?: string; rush?: string; recLine?: string; rec?: number; tgt?: number; recYds?: number; recTD?: number; def?: string; tackles?: number; snaps?: number | string; kick?: string; punt?: string; ret?: string; st?: string; ppr?: number | string; olLine?: string } }>): CareerFields {
  const present: CareerFields = {
    pass: false,
    rush: false,
    rec: false,
    def: false,
    snaps: false,
    kick: false,
    punt: false,
    ret: false,
    ppr: false,
  };
  for (const row of rows) {
    const box = row.box;
    if (!box) continue;
    if (box.pass && box.pass !== "-" && box.pass !== "—") present.pass = true;
    if (box.rush && box.rush !== "-" && box.rush !== "—") present.rush = true;
    if (
      (box.recLine && box.recLine !== "-" && box.recLine !== "—") ||
      box.rec != null ||
      box.tgt != null ||
      box.recYds != null ||
      box.recTD != null
    ) {
      present.rec = true;
    }
    if (box.def && box.def !== "-" && box.def !== "—") present.def = true;
    if (box.tackles != null) present.def = true;
    if (box.snaps != null && box.snaps !== "" && box.snaps !== "—") present.snaps = true;
    if (box.olLine && box.olLine !== "-" && box.olLine !== "—") present.snaps = true;
    if (box.kick && box.kick !== "-" && box.kick !== "—") present.kick = true;
    if (box.punt && box.punt !== "-" && box.punt !== "—") present.punt = true;
    if (box.ret && box.ret !== "-" && box.ret !== "—") present.ret = true;
    if (box.st && box.st !== "-" && box.st !== "—") present.snaps = true;
    if (box.ppr != null && box.ppr !== "" && box.ppr !== "-" && box.ppr !== "—") present.ppr = true;
  }
  return present;
}

export function CareerTable({ player, deskSlug, rows }: Props) {
  if (!rows.length) return null;
  const showRet = rows.some((row) => row.present.ret);
  const heads = headsFor(player, showRet);
  return (
    <div className="section" style={{ paddingLeft: 0, paddingRight: 0 }} id="career">
      <div className="section-head">
        <h2>Career</h2>
      </div>
      <div className="table-wrap">
        <table className="box-grid">
          <thead>
            <tr>
              {heads.map((head) => (
                <th key={head} scope="col">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const href =
                row.year === SEASON_YEAR
                  ? `${playerHref(deskSlug, player.id)}#game-log`
                  : playerSeasonHref(deskSlug, player.id, row.year);
              const cells = careerCells(player, row, showRet);
              return (
                <tr key={row.year}>
                  <th scope="row">
                    <Link href={href}>{row.year}</Link>
                  </th>
                  {cells.map((item) => (
                    <td key={item.key}>{item.value}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        One row per regular season on file. Games are weeks with a stored snap or box — a bye is never a game.
        Missing older-season fields stay blank. Open a season for that year&apos;s game log.
      </p>
    </div>
  );
}
