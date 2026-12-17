import { article, fixCountNouns } from "./grammar";

const TEAM_CANON: Record<string, string> = {
  WAS: "WSH",
  JAC: "JAX",
  LA: "LAR",
};

const TEAM_NAMES: Record<string, string> = {
  ARI: "Arizona Cardinals",
  ATL: "Atlanta Falcons",
  BAL: "Baltimore Ravens",
  BUF: "Buffalo Bills",
  CAR: "Carolina Panthers",
  CHI: "Chicago Bears",
  CIN: "Cincinnati Bengals",
  CLE: "Cleveland Browns",
  DAL: "Dallas Cowboys",
  DEN: "Denver Broncos",
  DET: "Detroit Lions",
  GB: "Green Bay Packers",
  HOU: "Houston Texans",
  IND: "Indianapolis Colts",
  JAX: "Jacksonville Jaguars",
  KC: "Kansas City Chiefs",
  LAC: "Los Angeles Chargers",
  LAR: "Los Angeles Rams",
  LV: "Las Vegas Raiders",
  MIA: "Miami Dolphins",
  MIN: "Minnesota Vikings",
  NE: "New England Patriots",
  NO: "New Orleans Saints",
  NYG: "New York Giants",
  NYJ: "New York Jets",
  OAK: "Oakland Raiders",
  PHI: "Philadelphia Eagles",
  PIT: "Pittsburgh Steelers",
  SD: "San Diego Chargers",
  SEA: "Seattle Seahawks",
  SF: "San Francisco 49ers",
  STL: "St. Louis Rams",
  TB: "Tampa Bay Buccaneers",
  TEN: "Tennessee Titans",
};

export function canonicalTeam(abbr: string | undefined | null): string {
  if (!abbr) return "";
  return TEAM_CANON[abbr] || abbr;
}

/**
 * Full name for that season.
 * Stored `LA` is the Rams (ingest maps LAR→LA; Chargers stay LAC/SD).
 * Years before the 2016 St. Louis→LA move keep the abbreviation.
 */
export function nflTeamName(abbr: string | undefined | null, year?: number): string {
  if (!abbr) return "";
  const raw = abbr.toUpperCase();
  if (raw === "LA") {
    if (year != null && year >= 2016) return "Los Angeles Rams";
    return "LA";
  }
  if (raw === "OAK") return "Oakland Raiders";
  if (raw === "SD") return "San Diego Chargers";
  if (raw === "STL") return "St. Louis Rams";
  if (raw === "WAS" || raw === "WSH") {
    if (year != null && year <= 2019) return "Washington Redskins";
    if (year != null && year <= 2021) return "Washington Football Team";
    return "Washington Commanders";
  }
  const code = canonicalTeam(raw);
  return TEAM_NAMES[code] || TEAM_NAMES[raw] || code;
}

export function withTheTeam(abbr: string | undefined | null, year?: number): string {
  const code = abbr || "";
  const name = nflTeamName(code, year);
  if (!name) return "";
  if (name === canonicalTeam(code) || name === code.toUpperCase()) return `with ${code}`;
  return `with the ${name}`;
}

export function formerPlayerBio(
  name: string,
  pos: string,
  schoolName: string,
  year: number,
  team: string,
): string {
  return `${name} was ${article(pos)} ${pos}. Played at ${schoolName}. Last NFL season on file: ${year} ${withTheTeam(team, year)}.`;
}

export function canonicalizeTeamsInText(text: string): string {
  return text.replace(/\bWAS\b/g, "WSH").replace(/\bJAC\b/g, "JAX").replace(/\bLA\b/g, "LAR");
}

export function formatStatText(value: unknown): string {
  if (value == null || value === "" || value === "-" || value === "—") return "—";
  return canonicalizeTeamsInText(fixCountNouns(String(value)));
}
