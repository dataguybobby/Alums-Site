import { countNoun } from "./grammar";
import { isDef, isOl, isSkill, num, pprValue, signedYds } from "./scoring";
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
  kr: number;
  krYds: number;
  pr: number;
  prYds: number;
  punts: number;
  puntYds: number;
  puntIn20: number;
  puntLong: number;
  puntTb: number;
  stSnaps: number;
  ppr: number;
  wins: number;
  losses: number;
  ties: number;
};

export function weekPlayed(box: WeekBox | undefined): boolean {
  if (!box) return false;
  if (box.dnp) return false;
  if (box.result && /^BYE\b/i.test(box.result)) return false;
  const snaps = num(box.snaps);
  if (snaps > 0) return true;
  return Boolean(box.pass || box.rush || box.recLine || box.def || box.olLine || box.kick || box.punt || box.ret || box.st);
}

export function weekLabel(box: WeekBox | undefined): "BYE" | "DNP" | "played" | "—" {
  if (!box) return "—";
  if (box.result && /^BYE\b/i.test(box.result)) return "BYE";
  if (weekPlayed(box)) return "played";
  if (box.result && box.result !== "—" && box.result !== "-") return "DNP";
  if (box.dnp) return "DNP";
  return "DNP";
}

/** Idle week-line copy: BYE, DNP, or Not played yet. Null when the player has a box. */
export function weekIdleLabel(box: WeekBox | undefined): "BYE" | "DNP" | "Not played yet" | null {
  const label = weekLabel(box);
  if (label === "played") return null;
  if (label === "BYE") return "BYE";
  const result = String(box?.result || "").trim();
  if (!result || result === "-" || result === "—" || label === "—") return "Not played yet";
  return "DNP";
}

function parsePass(box: WeekBox | undefined) {
  const pass = String(box?.pass || "");
  const cmpm = pass.match(/(\d+)\s*\/\s*(\d+)/);
  const td = pass.match(/(\d+)\s*TD/i);
  const ints = pass.match(/(\d+)\s*INT/i);
  return {
    cmp: cmpm ? num(cmpm[1]) : 0,
    att: cmpm ? num(cmpm[2]) : 0,
    passYds: signedYds(pass),
    passTd: td ? num(td[1]) : 0,
    ints: ints ? num(ints[1]) : 0,
  };
}

function parseKick(box: WeekBox | undefined) {
  const kick = String(box?.kick || "");
  const fg = kick.match(/(\d+)\s*\/\s*(\d+)\s*FG/i);
  const xp = kick.match(/(\d+)\s*\/\s*(\d+)\s*XP/i);
  return {
    fgMade: box?.fgMade != null ? num(box.fgMade) : fg ? num(fg[1]) : 0,
    fgAtt: box?.fgAtt != null ? num(box.fgAtt) : fg ? num(fg[2]) : 0,
    xpMade: box?.xpMade != null ? num(box.xpMade) : xp ? num(xp[1]) : 0,
    xpAtt: box?.xpAtt != null ? num(box.xpAtt) : xp ? num(xp[2]) : 0,
  };
}

function parseRet(box: WeekBox | undefined) {
  const ret = String(box?.ret || "");
  const kr = ret.match(/(\d+)\s*KR,\s*(-?\d+)\s*yds/i);
  const pr = ret.match(/(\d+)\s*PR,\s*(-?\d+)\s*yds/i);
  return {
    kr: kr ? num(kr[1]) : 0,
    krYds: kr ? num(kr[2]) : 0,
    pr: pr ? num(pr[1]) : 0,
    prYds: pr ? num(pr[2]) : 0,
  };
}

function parsePunt(box: WeekBox | undefined) {
  const punt = String(box?.punt || "");
  const count = punt.match(/(\d+)\s*punt/i);
  const yds = signedYds(punt);
  const in20 = punt.match(/(\d+)\s*in 20/i);
  const long = punt.match(/lng\s+(\d+)/i);
  const tb = punt.match(/(\d+)\s*TB/i);
  return {
    punts: count ? num(count[1]) : 0,
    puntYds: yds,
    puntIn20: in20 ? num(in20[1]) : 0,
    puntLong: long ? num(long[1]) : 0,
    puntTb: tb ? num(tb[1]) : 0,
  };
}

function parseStSnaps(box: WeekBox | undefined) {
  const st = String(box?.st || "");
  const match = st.match(/(\d+)\s*ST/i);
  return match ? num(match[1]) : 0;
}

function parseRecord(box: WeekBox | undefined): { wins: number; losses: number; ties: number } {
  const result = String(box?.result || "");
  if (/^BYE\b/i.test(result)) return { wins: 0, losses: 0, ties: 0 };
  if (/^W\b/.test(result)) return { wins: 1, losses: 0, ties: 0 };
  if (/^L\b/.test(result)) return { wins: 0, losses: 1, ties: 0 };
  if (/^T\b/.test(result)) return { wins: 0, losses: 0, ties: 1 };
  return { wins: 0, losses: 0, ties: 0 };
}

function parseRush(box: WeekBox | undefined) {
  const rush = String(box?.rush || "");
  const att = rush.match(/(\d+)\s*att/i);
  const td = rush.match(/(\d+)\s*TD/i);
  return {
    rushAtt: att ? num(att[1]) : 0,
    rushYds: signedYds(rush),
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
    kr: 0,
    krYds: 0,
    pr: 0,
    prYds: 0,
    punts: 0,
    puntYds: 0,
    puntIn20: 0,
    puntLong: 0,
    puntTb: 0,
    stSnaps: 0,
    ppr: 0,
    wins: 0,
    losses: 0,
    ties: 0,
  };
}

export function addBox(totals: SeasonTotals, box: WeekBox | undefined): SeasonTotals {
  if (!weekPlayed(box)) return totals;
  const pass = parsePass(box);
  const rush = parseRush(box);
  const kick = parseKick(box);
  const ret = parseRet(box);
  const punt = parsePunt(box);
  const record = parseRecord(box);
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
    fgMade: totals.fgMade + kick.fgMade,
    fgAtt: totals.fgAtt + kick.fgAtt,
    xpMade: totals.xpMade + kick.xpMade,
    xpAtt: totals.xpAtt + kick.xpAtt,
    kr: totals.kr + ret.kr,
    krYds: totals.krYds + ret.krYds,
    pr: totals.pr + ret.pr,
    prYds: totals.prYds + ret.prYds,
    punts: totals.punts + punt.punts,
    puntYds: totals.puntYds + punt.puntYds,
    puntIn20: totals.puntIn20 + punt.puntIn20,
    puntLong: Math.max(totals.puntLong, punt.puntLong),
    puntTb: totals.puntTb + punt.puntTb,
    stSnaps: totals.stSnaps + parseStSnaps(box),
    ppr: +(totals.ppr + pprValue(box)).toFixed(1),
    wins: totals.wins + record.wins,
    losses: totals.losses + record.losses,
    ties: totals.ties + record.ties,
  };
}

export function sumSeason(rows: WeekRow[]): SeasonTotals {
  return rows.reduce((totals, row) => addBox(totals, row.box), emptyTotals());
}

export type StatTile = { label: string; value: string };

function returnTiles(totals: SeasonTotals, n: (value: number) => string): StatTile[] {
  const tiles: StatTile[] = [];
  if (totals.pr || totals.prYds) {
    tiles.push({ label: "PR", value: n(totals.pr) }, { label: "PR yds", value: n(totals.prYds) });
  }
  if (totals.kr || totals.krYds) {
    tiles.push({ label: "KR", value: n(totals.kr) }, { label: "KR yds", value: n(totals.krYds) });
  }
  return tiles;
}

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
      ...returnTiles(totals, n),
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
      ...returnTiles(totals, n),
    ];
  }
  if (player.pos === "K") {
    return [
      { label: "FG", value: totals.games ? `${totals.fgMade}/${totals.fgAtt}` : "—" },
      { label: "XP", value: totals.games ? `${totals.xpMade}/${totals.xpAtt}` : "—" },
      ...returnTiles(totals, n),
      { label: "Games", value: String(totals.games) },
    ];
  }
  if (player.pos === "P") {
    const tiles: StatTile[] = [
      { label: "Punts", value: n(totals.punts) },
      { label: "Punt yds", value: n(totals.puntYds) },
    ];
    if (totals.punts && totals.puntYds) {
      tiles.push({ label: "Avg", value: (totals.puntYds / totals.punts).toFixed(1) });
    }
    if (totals.puntIn20) tiles.push({ label: "In 20", value: n(totals.puntIn20) });
    if (totals.puntLong) tiles.push({ label: "Long", value: n(totals.puntLong) });
    tiles.push({ label: "ST snaps", value: n(totals.stSnaps || totals.snaps) }, { label: "Games", value: String(totals.games) });
    return tiles;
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
      ...returnTiles(totals, n),
    ];
  }
  return [
    { label: "Games", value: String(totals.games) },
    { label: "Snaps", value: n(totals.snaps) },
    ...returnTiles(totals, n),
  ];
}

export function showsPpr(player: Player): boolean {
  return isSkill(player.pos);
}

export function seasonRecord(totals: SeasonTotals): string {
  if (totals.ties) return `${totals.wins}-${totals.losses}-${totals.ties}`;
  return `${totals.wins}-${totals.losses}`;
}

function retLine(totals: SeasonTotals): string {
  const bits: string[] = [];
  if (totals.kr) bits.push(`${totals.kr} KR, ${totals.krYds} yds`);
  if (totals.pr) bits.push(`${totals.pr} PR, ${totals.prYds} yds`);
  return bits.join(", ");
}

/** One board-row box from every played week on file. */
export function boardBoxFromTotals(totals: SeasonTotals): WeekBox {
  const box: WeekBox = {
    result: seasonRecord(totals),
    snaps: totals.snaps || totals.stSnaps,
    ppr: totals.ppr,
  };
  if (totals.cmp || totals.att || totals.passYds) {
    box.pass = `${totals.cmp}/${totals.att}, ${totals.passYds} yds${totals.passTd ? `, ${totals.passTd} TD` : ""}${
      totals.ints ? `, ${totals.ints} INT` : ""
    }`;
  }
  if (totals.rushAtt || totals.rushYds || totals.rushTd) {
    box.rush = `${totals.rushAtt} att, ${totals.rushYds} yds${totals.rushTd ? `, ${totals.rushTd} TD` : ""}`;
    if (totals.rushTd) box.rushTD = totals.rushTd;
  }
  if (totals.tgt || totals.rec || totals.recYds || totals.recTd) {
    box.tgt = totals.tgt;
    box.rec = totals.rec;
    box.recYds = totals.recYds;
    box.recTD = totals.recTd;
    box.recLine = `${totals.tgt} tgt, ${totals.rec} rec, ${totals.recYds} yds, ${totals.recTd} TD`;
  }
  if (totals.tackles || totals.sacks || totals.tfl || totals.pd || totals.defInt || totals.ff || totals.qbHits) {
    const bits: string[] = [];
    if (totals.tackles) bits.push(countNoun(totals.tackles, "tackle"));
    if (totals.sacks) bits.push(countNoun(totals.sacks, "sack"));
    if (totals.tfl) bits.push(`${totals.tfl} TFL`);
    if (totals.pd) bits.push(`${totals.pd} PD`);
    if (totals.defInt) bits.push(`${totals.defInt} INT`);
    if (totals.ff) bits.push(`${totals.ff} FF`);
    if (totals.qbHits) bits.push(`${totals.qbHits} QBH`);
    box.def = bits.join(", ");
    box.tackles = totals.tackles;
    box.sacks = totals.sacks;
    box.tfl = totals.tfl;
    box.pd = totals.pd;
    box.defInt = totals.defInt;
    box.ff = totals.ff;
    box.qbHits = totals.qbHits;
  }
  if (totals.fgAtt || totals.xpAtt) {
    box.kick = `${totals.fgMade}/${totals.fgAtt} FG, ${totals.xpMade}/${totals.xpAtt} XP`;
    box.fgMade = totals.fgMade;
    box.fgAtt = totals.fgAtt;
    box.xpMade = totals.xpMade;
    box.xpAtt = totals.xpAtt;
  }
  const ret = retLine(totals);
  if (ret) box.ret = ret;
  if (totals.punts || totals.puntYds) {
    const bits: string[] = [];
    if (totals.punts && totals.puntYds) bits.push(`${countNoun(totals.punts, "punt")}, ${totals.puntYds} yds`);
    else if (totals.punts) bits.push(countNoun(totals.punts, "punt"));
    else bits.push(`${totals.puntYds} punt yds`);
    if (totals.punts && totals.puntYds) bits.push(`${(totals.puntYds / totals.punts).toFixed(1)} avg`);
    if (totals.puntIn20) bits.push(`${totals.puntIn20} in 20`);
    if (totals.puntLong) bits.push(`lng ${totals.puntLong}`);
    if (totals.puntTb) bits.push(`${totals.puntTb} TB`);
    box.punt = bits.join(", ");
  }
  if (totals.stSnaps) box.st = `${totals.stSnaps} ST snaps`;
  if (totals.snaps && !box.pass && !box.rush && !box.recLine) {
    box.olLine = `${totals.snaps} snaps`;
  }
  return box;
}

export function seasonBoardBoxes(weekMaps: Array<Record<string, WeekBox>>): Record<string, WeekBox> {
  const byId = new Map<string, WeekBox[]>();
  for (const week of weekMaps) {
    for (const [id, box] of Object.entries(week)) {
      const rows = byId.get(id) || [];
      rows.push(box);
      byId.set(id, rows);
    }
  }
  const out: Record<string, WeekBox> = {};
  for (const [id, rows] of byId) {
    const totals = rows.reduce((sum, box) => addBox(sum, box), emptyTotals());
    if (!totals.games) continue;
    out[id] = boardBoxFromTotals(totals);
  }
  return out;
}
