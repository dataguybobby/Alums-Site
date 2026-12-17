import { getDeskBySchool } from "./desks";
import { countNoun } from "./grammar";
import { dash, hasSnap, isDef, isOl, isSkill, signedYdsToken, stored } from "./scoring";
import { canonicalTeam, formatStatText } from "./teams";
import type { DeskSlug, Player, WeekBox } from "./types";

export type TickerItem = {
  playerId?: string;
  desk?: DeskSlug;
  name: string;
  rest: string;
};

export function teamScore(box: WeekBox | undefined): string {
  if (box?.teamScore) return box.teamScore;
  const m = String(box?.result || "").match(/[WL]\s+\d+[–\-]\d+/);
  return m ? m[0] : "—";
}

export function statLine(player: Player, box: WeekBox | undefined): string {
  if (!hasSnap(box)) return "—";
  if (isOl(player.pos)) {
    if (box?.olLine && box.olLine !== "-" && box.olLine !== "—") return box.olLine;
    const snaps = Number(box?.snaps);
    if (Number.isFinite(snaps) && snaps > 0) return countNoun(snaps, "snap");
    return "—";
  }
  if (player.pos === "QB") return box?.pass && box.pass !== "-" ? box.pass : "—";
  if (player.pos === "RB") {
    const rush = box?.rush && box.rush !== "-" ? box.rush : "";
    const rec = box?.recLine && box.recLine !== "-" ? box.recLine : "";
    return [rush, rec].filter(Boolean).join(" | ") || "—";
  }
  if (player.pos === "WR" || player.pos === "TE") {
    return box?.recLine && box.recLine !== "-" ? box.recLine : "—";
  }
  if (player.pos === "K") return box?.kick && box.kick !== "-" ? box.kick : "—";
  if (isDef(player.pos)) {
    const def = box?.def && box.def !== "-" ? box.def : "";
    const st = box?.st ? `ST ${box.st}` : "";
    return [def, st].filter(Boolean).join(" | ") || "—";
  }
  return box?.note || "—";
}

export function pprCell(player: Player, box: WeekBox | undefined): string {
  if (!isSkill(player.pos)) return "—";
  if (!box || box.ppr == null || box.ppr === "" || box.ppr === "-" || box.ppr === "—") return "—";
  return String(box.ppr);
}

function tickerPpr(box: WeekBox | undefined): string {
  if (!box || box.ppr == null || box.ppr === "" || box.ppr === "-" || box.ppr === "—") return "";
  return ` · ${box.ppr} PPR`;
}

function tickerRest(player: Player, box: WeekBox | undefined): string {
  const tag = ` · ${player.pos} ${canonicalTeam(player.team) || player.team}`;
  if ((player.league || "NFL") === "CFL") {
    return `${tag} · CFL · ${formatStatText(box?.result || box?.note)}`;
  }
  if (player.pos === "QB") return `${tag} · ${formatStatText(box?.pass)}` + tickerPpr(box);
  if (player.pos === "RB") {
    const rush = box?.rush && box.rush !== "—" ? box.rush : box?.note || "—";
    return `${tag} · ${formatStatText(rush)}` + tickerPpr(box);
  }
  if (player.pos === "WR" || player.pos === "TE") {
    return `${tag} · ${formatStatText(box?.recLine || box?.note)}` + tickerPpr(box);
  }
  if (player.pos === "K") return `${tag} · ${formatStatText(box?.kick || box?.note)}`;
  if (isDef(player.pos)) {
    const def = formatStatText(box?.def || box?.note);
    const st = box?.st ? ` · ST ${formatStatText(box.st)}` : "";
    return `${tag} · ${def}${st}`;
  }
  if (isOl(player.pos)) {
    return `${tag} · ${formatStatText(box?.olLine || box?.result)}`;
  }
  return `${tag} · ${formatStatText(box?.note || box?.result)}`;
}

export function tickerItem(player: Player, box: WeekBox | undefined): TickerItem {
  const desk = (player.league || "NFL") === "CFL" ? undefined : getDeskBySchool(player.school);
  const slug = desk?.slug;
  return {
    name: player.name,
    rest: tickerRest(player, box),
    playerId: slug ? player.id : undefined,
    desk: slug,
  };
}

export function parseBox(box: WeekBox | undefined, pos: string) {
  const pass = String(box?.pass || "");
  const cmpm = pass.match(/(\d+)\s*\/\s*(\d+)/);
  const yds = signedYdsToken(pass);
  const td = pass.match(/(\d+)\s*TD/i);
  const ints = pass.match(/(\d+)\s*INT/i);
  const rush = String(box?.rush || "");
  const ratt = rush.match(/(\d+)\s*att/i);
  const ryds = signedYdsToken(rush);
  const rtd = rush.match(/(\d+)\s*TD/i);
  const recLine = String(box?.recLine || "");
  const recm = recLine.match(/(\d+)\s*rec/i);
  const recYdsToken = signedYdsToken(recLine);
  const passer = pos === "QB";
  return {
    cmp: passer && cmpm ? cmpm[1] : "—",
    att: passer && cmpm ? cmpm[2] : "—",
    pyds: passer ? (yds ?? "—") : "—",
    ptd: passer ? (td ? td[1] : "—") : "—",
    pint: passer ? (ints ? ints[1] : "—") : "—",
    ratt: ratt ? ratt[1] : "—",
    ryds: ryds ?? "—",
    rtd: rtd ? rtd[1] : box?.rushTD != null ? String(box.rushTD) : "—",
    rec: recm ? recm[1] : box?.rec != null ? String(box.rec) : "—",
    recy: box?.recYds != null ? String(box.recYds) : recYdsToken ?? "—",
    rectd: box?.recTD != null ? String(box.recTD) : "—",
    tack: box?.tackles != null ? String(box.tackles) : "—",
    sack: box?.sacks != null ? String(box.sacks) : "—",
  };
}

export function pct(a: string, b: string): string {
  const x = Number(a);
  const y = Number(b);
  if (!y || Number.isNaN(x) || Number.isNaN(y)) return "—";
  return ((x / y) * 100).toFixed(1);
}

export function avg(yds: string, att: string): string {
  const x = Number(yds);
  const y = Number(att);
  if (!y || Number.isNaN(x) || Number.isNaN(y)) return "—";
  return (x / y).toFixed(1);
}

export function roleLabel(player: Player): string {
  if (player.roster === "former") return "Former";
  if (player.roster === "practice") return "Practice squad";
  if (player.roster === "ir") return "IR";
  if (player.roster === "pup") return "PUP";
  const s = String(player.status || player.statusLabel || "").toLowerCase();
  if (/start/.test(s)) return "Starter";
  if (/practice/.test(s)) return "Practice squad";
  if (/backup|depth|rookie|limited/.test(s)) return "Rotation";
  if (/rotation/.test(s)) return "Rotation";
  return player.roster === "active" ? "Rotation" : player.statusLabel || player.status || "Rotation";
}

export { dash, stored };
