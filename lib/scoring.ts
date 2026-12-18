import { formatStatText } from "./teams";
import { DEF_POSITIONS, OL_POSITIONS, SKILL_POSITIONS, ST_POSITIONS, type WeekBox } from "./types";

export function isSkill(pos: string): boolean {
  return (SKILL_POSITIONS as readonly string[]).includes(pos);
}

export function isDef(pos: string): boolean {
  return (DEF_POSITIONS as readonly string[]).includes(pos);
}

export function isOl(pos: string): boolean {
  return (OL_POSITIONS as readonly string[]).includes(pos);
}

export function isSt(pos: string): boolean {
  return (ST_POSITIONS as readonly string[]).includes(pos);
}

export function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Keep a leading minus. `/(\d+)\s*yds/` would turn "-8 yds" into 8. */
export function signedYds(text: string | undefined | null): number {
  const match = String(text || "").match(/(-?\d+)\s*yds/i);
  return match ? num(match[1]) : 0;
}

export function signedYdsToken(text: string | undefined | null): string | null {
  const match = String(text || "").match(/(-?\d+)\s*yds/i);
  return match ? match[1] : null;
}

export function pprPass(yds: number, td: number, ints: number): number {
  return +(yds / 25 + td * 4 - ints * 2).toFixed(1);
}

export function pprRushRec(ry: number, rtd: number, rec: number, recy: number, rectd: number): number {
  return +(ry / 10 + rtd * 6 + rec + recy / 10 + rectd * 6).toFixed(1);
}

export function pprValue(box: WeekBox | undefined): number {
  const n = Number(box?.ppr);
  return Number.isFinite(n) ? n : 0;
}

export function isStubBox(box: WeekBox | undefined): boolean {
  if (!box) return true;
  if (box.dnp === true) return false;
  if (box.result && /^DNP\b/i.test(box.result)) return false;
  const snaps = Number(box.snaps);
  if (Number.isFinite(snaps) && snaps > 0) return false;
  if (box.pass && box.pass !== "-" && box.pass !== "—") return false;
  if (box.rush && box.rush !== "-" && box.rush !== "—") return false;
  if (box.recLine && box.recLine !== "-" && box.recLine !== "—") return false;
  if (box.def && box.def !== "-" && box.def !== "—" && box.def !== "played") return false;
  if (box.olLine && box.olLine !== "-") return false;
  if (box.kick && box.kick !== "-" && box.kick !== "—") return false;
  if (box.punt && box.punt !== "-" && box.punt !== "—") return false;
  if (box.ret && box.ret !== "-" && box.ret !== "—") return false;
  if (box.st && box.st !== "-" && box.st !== "—") return false;
  if (typeof box.ppr === "number" && box.ppr !== 0) return false;
  return true;
}

export function hasStatText(value: unknown): boolean {
  return Boolean(value) && value !== "-" && value !== "—";
}

export function hasSnap(box: WeekBox | undefined): boolean {
  if (!box) return false;
  if (box.dnp === true) return false;
  if (box.result && /^DNP\b/i.test(String(box.result))) return false;
  if (box.snaps != null && box.snaps !== "" && box.snaps !== "—") {
    const n = Number(box.snaps);
    if (!Number.isNaN(n) && n > 0) return true;
  }
  return (
    hasStatText(box.pass) ||
    hasStatText(box.rush) ||
    hasStatText(box.recLine) ||
    hasStatText(box.def) ||
    hasStatText(box.olLine) ||
    hasStatText(box.kick) ||
    hasStatText(box.punt) ||
    hasStatText(box.ret) ||
    hasStatText(box.st)
  );
}

export function dash(v: unknown): string {
  return formatStatText(v);
}

/** Empty string when a stored field is missing — never a placeholder dash. */
export function stored(v: unknown): string {
  if (v == null || v === "" || v === "-" || v === "—") return "";
  return formatStatText(v);
}
