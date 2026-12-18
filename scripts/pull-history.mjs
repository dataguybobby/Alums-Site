#!/usr/bin/env node
/**
 * Pull nflverse regular-season history for 2012–2025.
 *
 * Writes:
 *   data/players-history.json
 *   data/history-report.json
 *   data/weeks/<season>/NN.json   (REG only; same box shape as 2026)
 *
 * Does not change data/players.json ids. Does not include CFL.
 *
 *   node scripts/pull-history.mjs
 *   node scripts/pull-history.mjs --from 2012 --to 2012
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { downloadToCache, parseCsv, textFromDownload } from "./nflverse-csv.mjs";
import { SCHOOLS, SCHOOL_NAMES, emptySchoolCounts } from "./desks-config.mjs";
import { applyPuntsToBoxes, loadPuntWeeks, puntsForWeek } from "./pbp-punts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(root, ".nflverse-cache");
const FROM_DEFAULT = 2012;
const TO_DEFAULT = 2025;

const ROSTER_TEAM = { ARZ: "ARI", BLT: "BAL", CLV: "CLE", HST: "HOU", SL: "STL" };

function collegeParts(value) {
  return String(value || "")
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
}

function schoolFromCollege(value) {
  const hits = collegeParts(value).filter((p) => SCHOOL_NAMES.has(p));
  if (!hits.length) return null;
  return { school: SCHOOLS[hits[0]], collegeName: hits[0], extra: hits.slice(1) };
}

function nearMissTokens(value) {
  return collegeParts(value).filter((p) => {
    if (SCHOOL_NAMES.has(p)) return false;
    const lower = p.toLowerCase();
    return [...SCHOOL_NAMES].some((name) => lower.includes(name.toLowerCase()));
  });
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function pprPass(yds, td, ints) {
  return +(yds / 25 + td * 4 - ints * 2).toFixed(1);
}

function pprRushRec(ry, rtd, rec, recy, rectd) {
  return +(ry / 10 + rtd * 6 + rec + recy / 10 + rectd * 6).toFixed(1);
}

function skillPos(pos) {
  return pos === "QB" || pos === "RB" || pos === "WR" || pos === "TE";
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
  return pos || "";
}

function nflTeam(raw, season) {
  let t = ROSTER_TEAM[raw] || raw || "";
  if (t === "LAR") t = "LA";
  if (t === "WSH") t = "WAS";
  if (t === "JAC") t = "JAX";
  if ((t === "LA" || t === "LAR") && season <= 2015) t = "STL";
  if (t === "LAC" && season <= 2016) t = "SD";
  if (t === "LV" && season <= 2019) t = "OAK";
  if (t === "STL" && season >= 2016) t = "LA";
  if (t === "SD" && season >= 2017) t = "LAC";
  if (t === "OAK" && season >= 2020) t = "LV";
  return t;
}

function siteTeam(scheduleTeam) {
  if (scheduleTeam === "WAS") return "WSH";
  if (scheduleTeam === "JAC") return "JAX";
  return scheduleTeam || "";
}

function padWeek(n) {
  return String(n).padStart(2, "0");
}

function boxPlayed(box) {
  if (!box) return false;
  if (box.result && /^BYE\b/i.test(box.result)) return false;
  if (box.dnp) return false;
  if (num(box.snaps) > 0) return true;
  if (box.pass || box.rush || box.recLine || box.olLine || box.kick || box.punt || box.ret || box.st) return true;
  if (box.def && box.def !== "-" && box.def !== "—" && box.def !== "played") return true;
  return false;
}

function resultLine(game, teamAbbr) {
  const home = game.home_team === teamAbbr;
  const mine = home ? game.home_score : game.away_score;
  const opp = home ? game.away_score : game.home_score;
  const oppAbbr = siteTeam(home ? game.away_team : game.home_team);
  if (mine === "" || opp === "" || mine == null || opp == null) return "-";
  const ms = num(mine);
  const os = num(opp);
  const wl = ms > os ? "W" : ms < os ? "L" : "T";
  const vs = home ? `vs ${oppAbbr}` : `at ${oppAbbr}`;
  return `${wl} ${ms}-${os} ${vs}`;
}

function urlStats(season) {
  return `https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_${season}.csv.gz`;
}
function urlSnaps(season) {
  return `https://github.com/nflverse/nflverse-data/releases/download/snap_counts/snap_counts_${season}.csv.gz`;
}
function urlSnapsPlain(season) {
  return `https://github.com/nflverse/nflverse-data/releases/download/snap_counts/snap_counts_${season}.csv`;
}
function urlWeekly(season) {
  return `https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_${season}.csv.gz`;
}

async function loadCsv(url) {
  const buf = await downloadToCache(url, CACHE);
  return parseCsv(textFromDownload(url, buf));
}

async function loadSnaps(season, missing) {
  try {
    const rows = await loadCsv(urlSnaps(season));
    if (rows.length) return rows;
  } catch (err) {
    console.warn(`snaps gz ${season}: ${err.message}`);
  }
  try {
    const rows = await loadCsv(urlSnapsPlain(season));
    if (rows.length) return rows;
    missing.push({ season, field: "snap_counts", note: "file present but has no player rows" });
    return [];
  } catch (err) {
    missing.push({ season, field: "snap_counts", note: err.message });
    return [];
  }
}

function parseArgs(argv) {
  let from = FROM_DEFAULT;
  let to = TO_DEFAULT;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--from" && argv[i + 1]) from = Number(argv[++i]);
    else if (argv[i] === "--to" && argv[i + 1]) to = Number(argv[++i]);
    else if (argv[i] === "--season" && argv[i + 1]) {
      from = to = Number(argv[++i]);
    }
  }
  return { from, to };
}

function assignId(name, gsisId, team, usedIds) {
  let id = slugify(name);
  if (!id) id = `player-${String(gsisId).slice(-6)}`;
  if (!usedIds.has(id)) return id;
  const withTeam = `${id}-${siteTeam(team).toLowerCase()}`;
  if (!usedIds.has(withTeam)) return withTeam;
  const withGsis = `${id}-${String(gsisId).slice(-4)}`;
  if (!usedIds.has(withGsis)) return withGsis;
  let n = 2;
  while (usedIds.has(`${id}-${n}`)) n++;
  return `${id}-${n}`;
}

function applyStatRow(existing, row, game) {
  if (game) {
    existing.result = resultLine(game, nflTeam(row.team, Number(row.season)));
    if (game.espn) existing.event = String(game.espn);
  }
  const cmp = num(row.completions);
  const att = num(row.attempts);
  const pyds = num(row.passing_yards);
  const ptd = num(row.passing_tds);
  const pint = num(row.passing_interceptions);
  const ratt = num(row.carries);
  const ryds = num(row.rushing_yards);
  const rtd = num(row.rushing_tds);
  const rec = num(row.receptions);
  const tgt = num(row.targets);
  const recYds = num(row.receiving_yards);
  const recTD = num(row.receiving_tds);
  const solo = num(row.def_tackles_solo);
  const ast = num(row.def_tackle_assists);
  const tackles = num(row.def_tackles) || solo + ast;
  const sacks = num(row.def_sacks);
  const tfl = num(row.def_tackles_for_loss) || num(row.def_tfl);
  const pd = num(row.def_pass_defended) || num(row.def_passes_defended);
  const ints = num(row.def_interceptions);
  const kr = num(row.kickoff_returns);
  const kry = num(row.kickoff_return_yards);
  const pr = num(row.punt_returns);
  const pry = num(row.punt_return_yards);
  const fgMade = num(row.fg_made);
  const fgAtt = num(row.fg_att);
  const patMade = num(row.pat_made);
  const patAtt = num(row.pat_att);
  const stTd = num(row.special_teams_tds);

  if (att || pyds || ptd) {
    existing.pass = `${cmp}/${att}, ${pyds} yds${ptd ? `, ${ptd} TD` : ""}${pint ? `, ${pint} INT` : ""}`;
  }
  if (ratt || ryds || rtd) {
    existing.rush = `${ratt} att, ${ryds} yds${rtd ? `, ${rtd} TD` : ""}`;
    if (rtd) existing.rushTD = rtd;
  }
  if (tgt || rec || recYds || recTD) {
    existing.tgt = tgt;
    existing.rec = rec;
    existing.recYds = recYds;
    existing.recTD = recTD;
    existing.recLine = `${tgt} tgt, ${rec} rec, ${recYds} yds, ${recTD} TD`;
  }
  const ff = num(row.def_forced_fumbles) || num(row.def_fumbles_forced);
  const qbHits = num(row.def_qb_hits ?? row.def_qbhit ?? row.def_hurries);
  if (tackles || sacks || tfl || pd || ints || ff || qbHits) {
    const bits = [];
    if (tackles) bits.push(`${tackles} tackles`);
    if (sacks) bits.push(`${sacks} sack`);
    if (tfl) bits.push(`${tfl} TFL`);
    if (pd) bits.push(`${pd} PD`);
    if (ints) bits.push(`${ints} INT`);
    if (ff) bits.push(`${ff} FF`);
    if (qbHits) bits.push(`${qbHits} QBH`);
    existing.def = bits.join(", ");
    existing.tackles = tackles;
    existing.sacks = sacks;
    existing.tfl = tfl;
    existing.pd = pd;
    existing.defInt = ints;
    existing.ff = ff;
    existing.qbHits = qbHits;
  }
  if (kr || pr || stTd) {
    const bits = [];
    if (kr) bits.push(`${kr} KR, ${kry} yds`);
    if (pr) bits.push(`${pr} PR, ${pry} yds`);
    if (stTd) bits.push(`${stTd} ST TD`);
    existing.ret = bits.join(", ");
  }
  if (fgAtt || patAtt) {
    existing.kick = `${fgMade}/${fgAtt} FG, ${patMade}/${patAtt} XP`;
    existing.fgMade = fgMade;
    existing.fgAtt = fgAtt;
    existing.xpMade = patMade;
    existing.xpAtt = patAtt;
  }

  const skillPpr = +(pprPass(pyds, ptd, pint) + pprRushRec(ryds, rtd, rec, recYds, recTD)).toFixed(1);
  if (att || pyds || ratt || rec || tgt) existing.ppr = skillPpr;
  existing.source = "nflverse";
  return existing;
}

async function main() {
  const { from, to } = parseArgs(process.argv.slice(2));
  const pulledAt = new Date().toISOString();
  const lastUpdated = pulledAt.slice(0, 10);

  const currentPlayers = JSON.parse(fs.readFileSync(path.join(root, "data", "players.json"), "utf8"));
  const currentByGsis = new Map();
  const usedIds = new Set();
  for (const p of currentPlayers) {
    usedIds.add(p.id);
    if (p.gsisId) currentByGsis.set(p.gsisId, p);
  }

  console.log("Downloading nflverse players + schedules…");
  const nflPlayers = await loadCsv(
    "https://github.com/nflverse/nflverse-data/releases/download/players/players.csv.gz",
  );
  const gamesAll = await loadCsv(
    "https://github.com/nflverse/nflverse-data/releases/download/schedules/games.csv",
  );

  const byGsisPlayer = new Map();
  const byPfr = new Map();
  const collegeAmbiguity = [];
  const nearMiss = new Map();
  for (const row of nflPlayers) {
    if (row.gsis_id) byGsisPlayer.set(row.gsis_id, row);
    if (row.pfr_id) byPfr.set(row.pfr_id, row);
    const hit = schoolFromCollege(row.college_name);
    if (hit?.extra?.length) {
      collegeAmbiguity.push({
        gsisId: row.gsis_id,
        name: row.display_name,
        colleges: collegeParts(row.college_name),
      });
    }
    for (const token of nearMissTokens(row.college_name)) {
      nearMiss.set(token, (nearMiss.get(token) || 0) + 1);
    }
  }

  const historyByGsis = new Map();
  const report = {
    source: "nflverse",
    pulledAt,
    seasonType: "REG",
    postseasonIncluded: false,
    seasons: [],
    unmatched: { noGsis: [], statsUnmapped: [] },
    collegeNearMiss: {},
    collegeAmbiguity: [],
    missingFields: [],
    counts: {},
  };

  for (let season = from; season <= to; season++) {
    console.log(`Season ${season}…`);
    const weekGames = gamesAll.filter((g) => Number(g.season) === season && String(g.game_type || "REG").toUpperCase() === "REG");
    const regWeeks = [...new Set(weekGames.map((g) => Number(g.week)))].filter((n) => n > 0).sort((a, b) => a - b);
    const missing = [];

    const [weekly, stats, snaps] = await Promise.all([
      loadCsv(urlWeekly(season)),
      loadCsv(urlStats(season)),
      loadSnaps(season, missing),
    ]);

    const seasonStats = stats.filter((r) => String(r.season_type || "REG").toUpperCase() === "REG");
    const seasonSnaps = snaps.filter((r) => {
      const gt = String(r.game_type || r.season_type || "REG").toUpperCase();
      return gt === "REG" || gt === "";
    });

    const seasonPeople = new Map();

    function considerRow(gsisId, rosterRow, statsRow) {
      if (!gsisId) return;
      const nfl = byGsisPlayer.get(gsisId);
      const collegeRaw = rosterRow?.college || nfl?.college_name || "";
      const hit = schoolFromCollege(collegeRaw);
      if (!hit) return;
      const name = rosterRow?.full_name || nfl?.display_name || statsRow?.player_display_name || "";
      const team = nflTeam(rosterRow?.team || statsRow?.team || nfl?.latest_team, season);
      const pos = mapPos(rosterRow?.position, rosterRow?.depth_chart_position) || statsRow?.position || nfl?.position || "";
      let rec = seasonPeople.get(gsisId);
      if (!rec) {
        rec = {
          gsisId,
          name,
          school: hit.school,
          collegeName: hit.collegeName,
          team,
          teams: new Set(),
          pos,
          pfrId: rosterRow?.pfr_id || nfl?.pfr_id || "",
          espnId: rosterRow?.espn_id || nfl?.espn_id || "",
          jersey: rosterRow?.jersey_number || "",
          status: rosterRow?.status || "",
          weeks: new Set(),
          teamByWeek: new Map(),
          draftYear: rosterRow?.rookie_year || rosterRow?.entry_year || nfl?.rookie_season || "",
          draftNumber: rosterRow?.draft_number || nfl?.draft_number || "",
        };
        seasonPeople.set(gsisId, rec);
      }
      if (team) rec.teams.add(siteTeam(team));
      if (rosterRow?.week) {
        rec.weeks.add(Number(rosterRow.week));
        rec.teamByWeek.set(Number(rosterRow.week), team);
      }
      if (statsRow?.week && statsRow?.team) {
        rec.teamByWeek.set(Number(statsRow.week), nflTeam(statsRow.team, Number(statsRow.season) || season));
      }
      if (pos && !rec.pos) rec.pos = pos;
      if (!rec.espnId && (rosterRow?.espn_id || nfl?.espn_id)) rec.espnId = rosterRow?.espn_id || nfl?.espn_id;
      if (!rec.pfrId && (rosterRow?.pfr_id || nfl?.pfr_id)) rec.pfrId = rosterRow?.pfr_id || nfl?.pfr_id;
    }

    for (const row of weekly) {
      for (const token of nearMissTokens(row.college)) {
        nearMiss.set(token, (nearMiss.get(token) || 0) + 1);
      }
      const nfl = row.gsis_id ? byGsisPlayer.get(row.gsis_id) : null;
      const collegeRaw = row.college || nfl?.college_name || "";
      if (!schoolFromCollege(collegeRaw)) continue;
      if (!row.gsis_id) {
        report.unmatched.noGsis.push({
          season,
          name: row.full_name,
          team: row.team,
          college: collegeRaw,
        });
        continue;
      }
      considerRow(row.gsis_id, row, null);
    }
    for (const row of seasonStats) {
      const gsis = row.player_id;
      if (!gsis) continue;
      if (seasonPeople.has(gsis)) continue;
      const nfl = byGsisPlayer.get(gsis);
      if (!schoolFromCollege(nfl?.college_name)) continue;
      considerRow(gsis, null, row);
    }

    const mapping = new Map();
    for (const rec of seasonPeople.values()) {
      let hist = historyByGsis.get(rec.gsisId);
      if (!hist) {
        const current = currentByGsis.get(rec.gsisId);
        const id = current ? current.id : assignId(rec.name, rec.gsisId, rec.team, usedIds);
        usedIds.add(id);
        hist = {
          id,
          name: current?.name || rec.name,
          school: current?.school || rec.school,
          collegeName: rec.collegeName,
          current: Boolean(current),
          gsisId: rec.gsisId,
          espnId: rec.espnId ? String(rec.espnId) : current?.espnIds?.[0] || "",
          pfrId: rec.pfrId || "",
          seasons: [],
        };
        historyByGsis.set(rec.gsisId, hist);
      }
      hist.seasons.push({
        year: season,
        teams: [...rec.teams].filter(Boolean).sort(),
        pos: rec.pos || "",
        status: rec.status || "",
      });
      if (!hist.espnId && rec.espnId) hist.espnId = String(rec.espnId);
      if (!hist.pfrId && rec.pfrId) hist.pfrId = rec.pfrId;
      mapping.set(hist.id, rec);
    }

    const byGsis = new Map();
    const byPfrId = new Map();
    for (const [id, rec] of mapping) {
      byGsis.set(rec.gsisId, id);
      if (rec.pfrId) byPfrId.set(rec.pfrId, id);
    }

    const dir = path.join(root, "data", "weeks", String(season));
    fs.mkdirSync(dir, { recursive: true });
    const gsisById = new Map();
    for (const [id, rec] of mapping) {
      if (rec.gsisId) gsisById.set(id, rec.gsisId);
    }
    let puntWeeks = null;
    try {
      puntWeeks = await loadPuntWeeks(season, CACHE);
      console.log(`  PBP punts: ${puntWeeks.size} punters`);
    } catch (err) {
      console.warn(`  PBP punts unavailable ${season}: ${err.message}`);
    }

    let statsUnmapped = 0;
    const unknownTeam = [];
    for (const week of regWeeks) {
      const wg = weekGames.filter((g) => Number(g.week) === week);
      const gameByTeam = new Map();
      for (const g of wg) {
        gameByTeam.set(g.home_team, g);
        gameByTeam.set(g.away_team, g);
      }
      const scored = wg.filter((g) => g.home_score !== "" && g.home_score != null);
      const status = wg.length > 0 && scored.length === wg.length ? "final" : "provisional";
      const weekStats = seasonStats.filter((r) => Number(r.week) === week);
      const weekSnaps = seasonSnaps.filter((r) => Number(r.week) === week);

      const boxes = {};
      for (const [id, rec] of mapping) {
        const team = rec.teamByWeek.get(week) || rec.team;
        const game = gameByTeam.get(team);
        if (!game) {
          if (wg.length) {
            boxes[id] = { result: "BYE", snaps: 0, ppr: "-", dnp: false };
          } else {
            boxes[id] = { result: "-", snaps: 0, ppr: "-", dnp: true };
            unknownTeam.push({ id, week, team });
          }
        } else {
          const box = { result: resultLine(game, team), snaps: 0, ppr: "-" };
          if (game.espn) box.event = String(game.espn);
          if (rec.espnId) box.espnId = String(rec.espnId);
          boxes[id] = box;
        }
      }

      for (const row of weekStats) {
        const id = byGsis.get(row.player_id);
        if (!id) {
          const nfl = byGsisPlayer.get(row.player_id);
          if (schoolFromCollege(nfl?.college_name)) {
            statsUnmapped++;
            report.unmatched.statsUnmapped.push({
              season,
              week,
              gsisId: row.player_id,
              name: row.player_display_name || nfl?.display_name,
            });
          }
          continue;
        }
        const team = nflTeam(row.team, season);
        const game = gameByTeam.get(team);
        boxes[id] = applyStatRow(boxes[id] || { result: "-", snaps: 0, ppr: "-" }, row, game);
        if (row.espn_id && !boxes[id].espnId) boxes[id].espnId = String(row.espn_id);
      }

      for (const row of weekSnaps) {
        const id = byPfrId.get(row.pfr_player_id);
        if (!id) continue;
        const existing = boxes[id] || { result: "-", snaps: 0, ppr: "-" };
        const off = num(row.offense_snaps);
        const def = num(row.defense_snaps);
        const st = num(row.st_snaps);
        const total = off + def + st;
        if (total > 0) existing.snaps = total;
        else if (existing.pass || existing.rush || existing.recLine || existing.def || existing.kick || existing.punt || existing.ret) {
          existing.snaps = existing.snaps || 1;
        }
        if (st > 0) existing.st = `${st} ST snaps`;
        if (off > 0 && !existing.pass && !existing.rush && !existing.recLine) {
          existing.olLine = `${off} snaps`;
        }
        boxes[id] = existing;
      }

      if (puntWeeks) applyPuntsToBoxes(boxes, gsisById, puntsForWeek(puntWeeks, week));

      for (const id of Object.keys(boxes)) {
        const box = boxes[id];
        const rec = mapping.get(id);
        if ((box.pass || box.rush || box.recLine || box.def || box.kick || box.punt || box.ret) && !num(box.snaps)) {
          box.snaps = 1;
        }
        const bye = Boolean(box.result && /^BYE\b/i.test(box.result));
        const played = boxPlayed({ ...box, dnp: false });
        if (bye) {
          box.dnp = false;
          box.ppr = "-";
        } else if (!played) {
          box.dnp = true;
          box.ppr = "-";
        } else {
          box.dnp = false;
          if (!skillPos(rec?.pos)) box.ppr = "-";
          else if (!(box.pass || box.rush || box.recLine)) box.ppr = "-";
          else if (box.ppr === "-" || box.ppr == null || box.ppr === "") box.ppr = 0;
        }
      }

      const ordered = {};
      for (const id of Object.keys(boxes).sort()) ordered[id] = boxes[id];
      const payload = {
        week,
        season,
        lastUpdated,
        pulledAt,
        status,
        source: "nflverse",
        seasonType: "REG",
        players: ordered,
      };
      fs.writeFileSync(path.join(dir, `${padWeek(week)}.json`), JSON.stringify(payload, null, 2) + "\n");
    }

    const bySchool = emptySchoolCounts();
    for (const rec of seasonPeople.values()) {
      const hist = historyByGsis.get(rec.gsisId);
      const bucket = hist?.current ? "current" : "former";
      if (bySchool[rec.school]) bySchool[rec.school][bucket]++;
    }

    report.seasons.push({
      year: season,
      regWeeks: regWeeks,
      weekFiles: regWeeks.length,
      games: weekGames.length,
      snapRows: seasonSnaps.length,
      statsRows: seasonStats.length,
      weeklyRosterRows: weekly.length,
      players: [...seasonPeople.values()].length,
      statsUnmapped,
      unknownTeam: unknownTeam.length,
    });
    report.counts[season] = bySchool;
    report.missingFields.push(...missing);
    if (!seasonSnaps.length) {
      report.missingFields.push({ season, field: "snaps", note: "no usable snap-count rows; snaps inferred from stats when present" });
    }
    const missingEspn = [...seasonPeople.values()].filter((r) => !r.espnId).length;
    const missingPfr = [...seasonPeople.values()].filter((r) => !r.pfrId).length;
    if (missingEspn) report.missingFields.push({ season, field: "espnId", count: missingEspn });
    if (missingPfr) report.missingFields.push({ season, field: "pfrId", count: missingPfr });
  }

  const players = [...historyByGsis.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  for (const p of players) {
    if (!p.espnId) p.espnId = "";
    if (!p.pfrId) p.pfrId = "";
  }

  report.collegeNearMiss = Object.fromEntries([...nearMiss.entries()].sort((a, b) => b[1] - a[1]));
  report.collegeAmbiguity = collegeAmbiguity.slice(0, 50);
  report.collegeAmbiguityTotal = collegeAmbiguity.length;
  report.playerTotals = {
    historical: players.length,
    currentAlsoOnSite: players.filter((p) => p.current).length,
    formerOnly: players.filter((p) => !p.current).length,
  };
  report.unmatched.noGsis = uniqueBy(report.unmatched.noGsis, (x) => `${x.season}|${x.name}|${x.team}`).slice(0, 80);
  report.unmatched.statsUnmapped = uniqueBy(report.unmatched.statsUnmapped, (x) => `${x.season}|${x.gsisId}`).slice(
    0,
    80,
  );

  const historyDoc = {
    meta: {
      source: "nflverse",
      pulledAt,
      seasons: Array.from({ length: to - from + 1 }, (_, i) => from + i),
      seasonType: "REG",
      postseasonIncluded: false,
      collegeMatch: "exact token of college / college_name split on ';'",
      schools: SCHOOLS,
    },
    players,
  };

  fs.writeFileSync(path.join(root, "data", "players-history.json"), JSON.stringify(historyDoc, null, 2) + "\n");
  fs.writeFileSync(path.join(root, "data", "history-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(`wrote ${players.length} historical players, seasons ${from}–${to}`);
}

function uniqueBy(arr, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const k = keyFn(item);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
