import { fixCountNouns } from "./grammar";

const TEAM_CANON: Record<string, string> = {
  WAS: "WSH",
  JAC: "JAX",
};

export function canonicalTeam(abbr: string | undefined | null): string {
  if (!abbr) return "";
  return TEAM_CANON[abbr] || abbr;
}

export function canonicalizeTeamsInText(text: string): string {
  return text.replace(/\bWAS\b/g, "WSH").replace(/\bJAC\b/g, "JAX");
}

export function formatStatText(value: unknown): string {
  if (value == null || value === "" || value === "-" || value === "—") return "—";
  return canonicalizeTeamsInText(fixCountNouns(String(value)));
}
