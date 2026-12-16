#!/usr/bin/env node
/**
 * Add current-NFL alumni missing from data/players.json using nflverse roster_2026.csv.
 * College match is an exact token in the college field (split on ";").
 * Status kept: ACT (53), DEV (practice), RES (IR). Existing rows are left alone.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UA = "TheAlums/1.0 (+https://thealums.com)";
const ROSTER_URL = "https://github.com/nflverse/nflverse-data/releases/download/rosters/roster_2026.csv";

const COLLEGE = {
  Oregon: "oregon",
  Alabama: "alabama",
  "Ohio State": "ohiostate",
  Georgia: "georgia",
  "Penn State": "pennstate",
};

const TEAM_ABBR = { LA: "LAR", WAS: "WSH", JAC: "JAX" };
const TEAM_NAMES = {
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
  LV: "Las Vegas Raiders",
  LAC: "Los Angeles Chargers",
  LAR: "Los Angeles Rams",
  MIA: "Miami Dolphins",
  MIN: "Minnesota Vikings",
  NE: "New England Patriots",
  NO: "New Orleans Saints",
  NYG: "New York Giants",
  NYJ: "New York Jets",
  PHI: "Philadelphia Eagles",
  PIT: "Pittsburgh Steelers",
  SEA: "Seattle Seahawks",
  SF: "San Francisco 49ers",
  TB: "Tampa Bay Buccaneers",
  TEN: "Tennessee Titans",
  WSH: "Washington Commanders",
};

const KEEP = new Set(["ACT", "DEV", "RES"]);
const SKILL = new Set(["QB", "RB", "WR", "TE", "K"]);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQuotes = false;
      } else cur += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cur = "";
    } else cur += c;
  }
  if (cur.length || row.length) {
    row.push(cur.replace(/\r$/, ""));
    rows.push(row);
  }
  const header = rows.shift();
  if (!header) return [];
  return rows
    .filter((r) => r.some((cell) => cell && cell.trim()))
    .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapPos(position, depth) {
  const raw = String(depth || position || "").toUpperCase();
  if (["QB", "RB", "WR", "TE", "K", "P", "LS", "CB", "S", "DB", "LB", "OLB", "ILB", "MLB"].includes(raw)) {
    if (raw === "ILB" || raw === "MLB") return "LB";
    return raw;
  }
  const pos = String(position || "").toUpperCase();
  if (pos === "FB") return "RB";
  if (["T", "OT"].includes(pos)) return "OT";
  if (["G", "OG", "C", "OC", "IOL", "OL"].includes(pos)) return "OL";
  if (["DE", "DT", "NT", "DL", "EDGE"].includes(pos)) return "DL";
  if (["LB", "ILB", "MLB"].includes(pos)) return "LB";
  if (pos === "OLB") return "OLB";
  if (pos === "CB") return "CB";
  if (["FS", "SS", "S", "SAF"].includes(pos)) return "S";
  if (pos === "DB") return "DB";
  if (pos === "K") return "K";
  if (pos === "P") return "P";
  if (pos === "LS") return "LS";
  return pos || "DB";
}

function rosterStatus(status) {
  if (status === "DEV") return { roster: "practice", status: "Practice squad", statusLabel: "Practice squad" };
  if (status === "RES") return { roster: "ir", status: "Reserve/Injured", statusLabel: "Reserve/Injured" };
  return { roster: "active", status: "Active", statusLabel: "Active" };
}

function draftLabel(row) {
  const year = row.rookie_year || row.entry_year;
  const num = row.draft_number;
  if (year && num) return `${year} · pick ${num}`;
  if (year) return String(year);
  return "—";
}

function displayTeam(abbr) {
  return TEAM_ABBR[abbr] || abbr;
}

async function main() {
  const playersPath = path.join(root, "data", "players.json");
  const players = JSON.parse(fs.readFileSync(playersPath, "utf8"));
  const before = {};
  for (const p of players) {
    before[p.school] = (before[p.school] || 0) + ((p.league || "NFL") === "CFL" ? 0 : 1);
  }

  const res = await fetch(ROSTER_URL, { headers: { accept: "*/*", "user-agent": UA }, redirect: "follow" });
  if (!res.ok) throw new Error(`roster ${res.status}`);
  const rows = parseCsv(await res.text());
  const latest = new Map();
  for (const row of rows) {
    if (!row.gsis_id) continue;
    const week = Number(row.week || 0);
    const prev = latest.get(row.gsis_id);
    if (!prev || Number(prev.week || 0) < week) latest.set(row.gsis_id, row);
  }

  const haveGsis = new Set(players.map((p) => p.gsisId).filter(Boolean));
  const haveIds = new Set(players.map((p) => p.id));
  const added = [];

  for (const row of latest.values()) {
    if (!KEEP.has(row.status)) continue;
    const parts = String(row.college || "")
      .split(";")
      .map((p) => p.trim())
      .filter(Boolean);
    const school = parts.map((p) => COLLEGE[p]).find(Boolean);
    if (!school) continue;
    if (haveGsis.has(row.gsis_id)) continue;
    const name = row.full_name || `${row.first_name} ${row.last_name}`.trim();
    if (!name) continue;
    let id = slugify(name);
    if (!id) continue;
    if (haveIds.has(id)) id = `${id}-${displayTeam(row.team).toLowerCase()}`;
    if (haveIds.has(id)) id = `${id}-${String(row.gsis_id).slice(-4)}`;
    haveIds.add(id);
    haveGsis.add(row.gsis_id);
    const team = displayTeam(row.team);
    const flags = rosterStatus(row.status);
    const pos = mapPos(row.position, row.depth_chart_position);
    const years = Number(row.years_exp);
    const jersey = Number(row.jersey_number);
    const espn = row.espn_id ? [String(row.espn_id)] : [];
    players.push({
      id,
      name,
      pos,
      team,
      teamName: TEAM_NAMES[team] || team,
      league: "NFL",
      school,
      years: Number.isFinite(years) ? years : null,
      draft: draftLabel(row),
      yearsAtSchool: "",
      status: flags.status,
      jersey: Number.isFinite(jersey) ? jersey : 0,
      featured: false,
      fantasyRelevant: SKILL.has(pos),
      roster: flags.roster,
      statusLabel: flags.statusLabel,
      bio: "",
      espnIds: espn,
      gsisId: row.gsis_id,
      season: {},
      fantasy: {},
    });
    added.push({ id, name, school, team, pos, gsisId: row.gsis_id, status: row.status });
  }

  players.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  fs.writeFileSync(playersPath, `${JSON.stringify(players, null, 2)}\n`);

  const after = {};
  for (const p of players) {
    after[p.school] = (after[p.school] || 0) + ((p.league || "NFL") === "CFL" ? 0 : 1);
  }
  console.log(`added ${added.length} players from nflverse roster_2026.csv (latest week per gsis_id, ACT/DEV/RES)`);
  for (const school of Object.keys({ ...before, ...after })) {
    console.log(`  ${school}: ${before[school] || 0} -> ${after[school] || 0}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
