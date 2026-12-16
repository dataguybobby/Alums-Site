import { isDef, isOl, isSkill, num, pprValue } from "./scoring";
import type { Player, WeekBox } from "./types";

export type WeekRow = { week: number; box: WeekBox | undefined };

export type SeasonTotals = {
  games: number;
  cmp: number;
  att: number;
  passYds: number;
  passTd: number;
  ints: number;
  rushAtt: number;
  rushYds: number;
  rushTd: number;
  tgt: number;
  rec: number;
  recYds: number;
  recTd: number;
  tackles: number;
  sacks: number;
  tfl: number;
  pd: number;
  defInt: number;
  ff: number;
  qbHits: number;
  snaps: number;
  fgMade: number;
  fgAtt: number;
  xpMade: number;
  xpAtt: number;
  ppr: number;
};

export function weekPlayed(box: WeekBox | undefined): boolean {
  if (!box) return false;
  if (box.dnp) return false;
  if (box.result && /^BYE\b/i.test(box.result)) return false;
  const snaps = num(box.snaps);
  if (snaps > 0) return true;
  return Boolean(box.pass || box.rush || box.recLine || box.def || box.olLine || box.kick);
}

export function weekLabel(box: WeekBox | undefined): "BYE" | "DNP" | "played" | "—" {
  if (!box) return "—";
  if (box.result && /^BYE\b/i.test(box.result)) return "BYE";
  if (weekPlayed(box)) return "played";
  if (box.result && box.result !== "—" && box.result !== "-") return "DNP";
  if (box.dnp) return "DNP";
  return "DNP";
}

function parsePass(box: WeekBox | undefined) {
  const pass = String(box?.pass || "");
  const cmpm = pass.match(/(\d+)\s*\/\s*(\d+)/);
  const yds = pass.match(/(\d+)\s*yds/i);
  const td = pass.match(/(\d+)\s*TD/i);
  const ints = pass.match(/(\d+)\s*INT/i);
  return {
    cmp: cmpm ? num(cmpm[1]) : 0,
    att: cmpm ? num(cmpm[2]) : 0,
    passYds: yds ? num(yds[1]) : 0,
    passTd: td ? num(td[1]) : 0,
    ints: ints ? num(ints[1]) : 0,
  };
}

function parseRush(box: WeekBox | undefined) {
  const rush = String(box?.rush || "");
  const att = rush.match(/(\d+)\s*att/i);
  const yds = rush.match(/(\d+)\s*yds/i);
  const td = rush.match(/(\d+)\s*TD/i);
  return {
    rushAtt: att ? num(att[1]) : 0,
    rushYds: yds ? num(yds[1]) : 0,
    rushTd: td ? num(td[1]) : num(box?.rushTD),
  };
}

export function emptyTotals(): SeasonTotals {
  return {
    games: 0,
    cmp: 0,
    att: 0,
    passYds: 0,
    passTd: 0,
    ints: 0,
    rushAtt: 0,
    rushYds: 0,
    rushTd: 0,
    tgt: 0,
    rec: 0,
    recYds: 0,
    recTd: 0,
    tackles: 0,
    sacks: 0,
    tfl: 0,
    pd: 0,
    defInt: 0,
    ff: 0,
    qbHits: 0,
    snaps: 0,
    fgMade: 0,
    fgAtt: 0,
    xpMade: 0,
    xpAtt: 0,
    ppr: 0,
  };
}

export function addBox(totals: SeasonTotals, box: WeekBox | undefined): SeasonTotals {
  if (!weekPlayed(box)) return totals;
  const pass = parsePass(box);
  const rush = parseRush(box);
  return {
    games: totals.games + 1,
    cmp: totals.cmp + pass.cmp,
    att: totals.att + pass.att,
    passYds: totals.passYds + pass.passYds,
    passTd: totals.passTd + pass.passTd,
    ints: totals.ints + pass.ints,
    rushAtt: totals.rushAtt + rush.rushAtt,
    rushYds: totals.rushYds + rush.rushYds,
    rushTd: totals.rushTd + rush.rushTd,
    tgt: totals.tgt + num(box?.tgt),
    rec: totals.rec + num(box?.rec),
    recYds: totals.recYds + num(box?.recYds),
    recTd: totals.recTd + num(box?.recTD),
    tackles: totals.tackles + num(box?.tackles),
    sacks: totals.sacks + num(box?.sacks),
    tfl: totals.tfl + num(box?.tfl),
    pd: totals.pd + num(box?.pd),
    defInt: totals.defInt + num(box?.defInt),
    ff: totals.ff + num(box?.ff),
    qbHits: totals.qbHits + num(box?.qbHits),
    snaps: totals.snaps + num(box?.snaps),
    fgMade: totals.fgMade + num(box?.fgMade),
    fgAtt: totals.fgAtt + num(box?.fgAtt),
    xpMade: totals.xpMade + num(box?.xpMade),
    xpAtt: totals.xpAtt + num(box?.xpAtt),
    ppr: +(totals.ppr + pprValue(box)).toFixed(1),
  };
}

export function sumSeason(rows: WeekRow[]): SeasonTotals {
  return rows.reduce((totals, row) => addBox(totals, row.box), emptyTotals());
}

export type StatTile = { label: string; value: string };

export function seasonTiles(player: Player, totals: SeasonTotals): StatTile[] {
  const n = (value: number) => (totals.games ? String(value) : "—");
  if (player.pos === "QB") {
    return [
      { label: "Pass yds", value: n(totals.passYds) },
      { label: "Pass TD", value: n(totals.passTd) },
      { label: "INT", value: n(totals.ints) },
      { label: "C/A", value: totals.games ? `${totals.cmp}/${totals.att}` : "—" },
      { label: "Rush yds", value: n(totals.rushYds) },
      { label: "Rush TD", value: n(totals.rushTd) },
      { label: "PPR", value: n(totals.ppr) },
      { label: "Games", value: String(totals.games) },
    ];
  }
  if (player.pos === "RB" || player.pos === "WR" || player.pos === "TE") {
    return [
      { label: "Rush yds", value: n(totals.rushYds) },
      { label: "Rush TD", value: n(totals.rushTd) },
      { label: "Targets", value: n(totals.tgt) },
      { label: "Receptions", value: n(totals.rec) },
      { label: "Rec yds", value: n(totals.recYds) },
      { label: "Rec TD", value: n(totals.recTd) },
      { label: "PPR", value: n(totals.ppr) },
      { label: "Games", value: String(totals.games) },
    ];
  }
  if (player.pos === "K") {
    return [
      { label: "FG", value: totals.games ? `${totals.fgMade}/${totals.fgAtt}` : "—" },
      { label: "XP", value: totals.games ? `${totals.xpMade}/${totals.xpAtt}` : "—" },
      { label: "Games", value: String(totals.games) },
    ];
  }
  if (isOl(player.pos)) {
    return [
      { label: "Games", value: String(totals.games) },
      { label: "Snaps", value: n(totals.snaps) },
    ];
  }
  if (isDef(player.pos)) {
    return [
      { label: "Tackles", value: n(totals.tackles) },
      { label: "Sacks", value: n(totals.sacks) },
      { label: "TFL", value: n(totals.tfl) },
      { label: "PD", value: n(totals.pd) },
      { label: "INT", value: n(totals.defInt) },
      { label: "FF", value: n(totals.ff) },
      { label: "QB hits", value: n(totals.qbHits) },
      { label: "Games", value: String(totals.games) },
    ];
  }
  return [
    { label: "Games", value: String(totals.games) },
    { label: "Snaps", value: n(totals.snaps) },
  ];
}

export function showsPpr(player: Player): boolean {
  return isSkill(player.pos);
}
