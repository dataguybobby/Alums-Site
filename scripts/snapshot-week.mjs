#!/usr/bin/env node
/**
 * Build a durable week snapshot from nflverse (primary) with ESPN fallback.
 *
 *   npm run snapshot -- --week 14
 *   npm run snapshot -- --week 11 --week 12 --week 13 --week 14
 *   npm run snapshot -- --latest
 *   npm run snapshot -- --all
 *   npm run snapshot -- --audit-only
 *   npm run snapshot -- --map-ids
 *
 * No API keys. Writes data/weeks/YYYY/NN.json and updates gsis/espn ids on players.json.
 */
import { gunzipSync } from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COLLEGE } from "./desks-config.mjs";
import { applyPuntsToBoxes, gsisByPlayerId, loadPuntWeeks, puntsForWeek } from "./pbp-punts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SEASON = 2026;
const MIN_WEEK = 1;
const MAX_WEEK = 18;
const UA = "TheAlums/1.0 (+https://thealums.com)";

const NFLVERSE = {
  stats: `https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_${SEASON}.csv.gz`,
  players: "https://github.com/nflverse/nflverse-data/releases/download/players/players.csv.gz",
  games: "https://github.com/nflverse/nflverse-data/releases/download/schedules/games.csv",
  snaps: `https://github.com/nflverse/nflverse-data/releases/download/snap_counts/snap_counts_${SEASON}.csv.gz`,
  rosterWeekly: `https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_${SEASON}.csv`,
  rosterWeeklyGz: `https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_${SEASON}.csv.gz`,
};

const ESPN_SCOREBOARD = "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard";
const ESPN_SUMMARY = "https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary";

const TEAM_ABBR = { LA: "LAR", WAS: "WSH" };
const SITE_TO_NFLVERSE = { LAR: "LA", JAC: "JAX" };

function nflverseTeam(siteAbbr) {
  return SITE_TO_NFLVERSE[siteAbbr] || siteAbbr;
}

const cache = new Map();

function padWeek(n) {
  return String(n).padStart(2, "0");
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

function normName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function displayTeam(abbr) {
  return TEAM_ABBR[abbr] || abbr;
}

function skillPos(pos) {
  return pos === "QB" || pos === "RB" || pos === "WR" || pos === "TE";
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

function parseCsv(text) {
  if (!text || !String(text).trim()) return [];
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

async function download(url) {
  if (cache.has(url)) return cache.get(url);
  const res = await fetch(url, {
    headers: { accept: "*/*", "user-agent": UA },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const unzipped = url.endsWith(".gz") ? gunzipSync(buf) : buf;
  const text = unzipped.toString("utf8");
  cache.set(url, text);
  return text;
}

async function downloadOptional(url) {
  try {
    return await download(url);
  } catch (err) {
    console.warn(`skip ${url}: ${err.message}`);
    return "";
  }
}

async function loadNflverse() {
  const [statsText, playersText, gamesText, snapsText, rosterText, rosterGz] = await Promise.all([
    download(NFLVERSE.stats),
    download(NFLVERSE.players),
    download(NFLVERSE.games),
    download(NFLVERSE.snaps),
    downloadOptional(NFLVERSE.rosterWeekly),
    downloadOptional(NFLVERSE.rosterWeeklyGz),
  ]);
  const rosterRaw = rosterText || rosterGz;
  return {
    stats: parseCsv(statsText),
    nflPlayers: parseCsv(playersText),
    games: parseCsv(gamesText).filter((g) => Number(g.season) === SEASON),
    snaps: parseCsv(snapsText),
    rosterWeekly: parseCsv(rosterRaw).filter((r) => !r.season || Number(r.season) === SEASON),
  };
}

function collegeParts(collegeName) {
  return String(collegeName || "")
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
}

function mapRoster(sitePlayers, nflPlayers) {
  const report = { matched: [], unmatched: [], ambiguous: [] };
  const byId = new Map();

  for (const p of sitePlayers) {
    if (p.league === "CFL") continue;
    const want = COLLEGE[p.school];
    const name = normName(p.name);
    let cands = nflPlayers.filter(
      (row) => collegeParts(row.college_name).includes(want) && normName(row.display_name) === name,
    );
    if (!cands.length) {
      cands = nflPlayers.filter((row) => normName(row.display_name) === name);
    }
    if (cands.length > 1) {
      const team = cands.filter((row) => row.latest_team === p.team);
      if (team.length === 1) cands = team;
      else {
        const recent = cands.filter((row) => row.last_season === String(SEASON));
        if (recent.length === 1) cands = recent;
      }
    }
    if (cands.length === 1) {
      const row = cands[0];
      byId.set(p.id, {
        gsisId: row.gsis_id,
        espnId: row.espn_id ? String(row.espn_id) : "",
        pfrId: row.pfr_id || "",
        displayName: row.display_name,
      });
      report.matched.push({ id: p.id, name: p.name, gsisId: row.gsis_id, espnId: row.espn_id });
    } else if (cands.length > 1) {
      report.ambiguous.push({
        id: p.id,
        name: p.name,
        team: p.team,
        options: cands.map((c) => `${c.display_name} ${c.latest_team} ${c.gsis_id}`),
      });
    } else {
      report.unmatched.push({ id: p.id, name: p.name, team: p.team, school: p.school });
    }
  }
  return { byId, report };
}

function applyIds(sitePlayers, mapping) {
  let changed = 0;
  for (const p of sitePlayers) {
    const m = mapping.get(p.id);
    if (!m) continue;
    if (p.gsisId !== m.gsisId) {
      p.gsisId = m.gsisId;
      changed++;
    }
    if (m.espnId) {
      const ids = Array.isArray(p.espnIds) ? p.espnIds.map(String) : [];
      if (!ids.includes(m.espnId)) {
        p.espnIds = [...ids, m.espnId];
        changed++;
      }
    }
  }
  return changed;
}

function resultLine(game, teamAbbr) {
  const home = game.home_team === teamAbbr;
  const mine = home ? game.home_score : game.away_score;
  const opp = home ? game.away_score : game.home_score;
  const oppAbbr = displayTeam(home ? game.away_team : game.home_team);
  if (mine === "" || opp === "" || mine == null || opp == null) return "-";
  const ms = num(mine);
  const os = num(opp);
  const wl = ms > os ? "W" : ms < os ? "L" : "T";
  const vs = home ? `vs ${oppAbbr}` : `at ${oppAbbr}`;
  return `${wl} ${ms}-${os} ${vs}`;
}

function stub() {
  return { result: "-", snaps: 0, ppr: "-" };
}

function buildNflverseWeek(week, sitePlayers, mapping, bundle) {
  const weekStats = bundle.stats.filter(
    (r) => Number(r.week) === week && String(r.season_type || "REG").toUpperCase() === "REG",
  );
  const weekGames = bundle.games.filter(
    (g) => Number(g.week) === week && String(g.game_type || "REG").toUpperCase() === "REG",
  );
  const weekSnaps = bundle.snaps.filter((r) => Number(r.week) === week);

  if (!weekStats.length) {
    return { ok: false, reason: "no nflverse player rows", week, players: {}, games: weekGames.length };
  }

  const byGsis = new Map();
  for (const [id, m] of mapping) if (m.gsisId) byGsis.set(m.gsisId, id);

  const byPfr = new Map();
  for (const [id, m] of mapping) if (m.pfrId) byPfr.set(m.pfrId, id);

  const gameByTeam = new Map();
  for (const g of weekGames) {
    gameByTeam.set(g.home_team, g);
    gameByTeam.set(g.away_team, g);
  }
  const scored = weekGames.filter((g) => g.home_score !== "" && g.home_score != null);
  const status = weekGames.length > 0 && scored.length === weekGames.length ? "final" : "provisional";

  const boxes = {};
  for (const p of sitePlayers) {
    if (p.league === "CFL") continue;
    const m = mapping.get(p.id);
    const teamGame = gameByTeam.get(nflverseTeam(p.team));
    if (!teamGame) {
      boxes[p.id] = { result: "BYE", snaps: 0, ppr: "-" };
    } else {
      boxes[p.id] = {
        result: resultLine(teamGame, nflverseTeam(p.team)),
        snaps: 0,
        ppr: "-",
      };
      if (teamGame.espn) boxes[p.id].event = String(teamGame.espn);
      if (m?.espnId) boxes[p.id].espnId = m.espnId;
    }
  }

  const snapFor = new Map();
  for (const row of weekSnaps) {
    const id = byPfr.get(row.pfr_player_id);
    if (!id) continue;
    const off = num(row.offense_snaps);
    const def = num(row.defense_snaps);
    const st = num(row.st_snaps);
    snapFor.set(id, { off, def, st, total: off + def + st });
  }

  for (const row of weekStats) {
    const id = byGsis.get(row.player_id);
    if (!id) continue;
    const existing = boxes[id] || stub();
    const team = row.team;
    const game = gameByTeam.get(team);
    if (game) {
      existing.result = resultLine(game, team);
      if (game.espn) existing.event = String(game.espn);
    }
    const m = mapping.get(id);
    if (m?.espnId) existing.espnId = m.espnId;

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
    const ff = num(row.def_forced_fumbles);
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
    boxes[id] = existing;
  }

  for (const [id, snaps] of snapFor) {
    const existing = boxes[id] || stub();
    if (snaps.total > 0) existing.snaps = snaps.total;
    else if (existing.pass || existing.rush || existing.recLine || existing.def || existing.kick || existing.punt || existing.ret) {
      existing.snaps = existing.snaps || 1;
    }
    if (snaps.st > 0) existing.st = `${snaps.st} ST snaps`;
    if (snaps.off > 0 && !existing.pass && !existing.rush && !existing.recLine) {
      existing.olLine = `${snaps.off} snaps`;
    }
    boxes[id] = existing;
  }

  const bySite = new Map(sitePlayers.map((p) => [p.id, p]));
  for (const id of Object.keys(boxes)) {
    const box = boxes[id];
    const player = bySite.get(id);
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
      if (!skillPos(player?.pos)) box.ppr = "-";
      else if (!(box.pass || box.rush || box.recLine)) box.ppr = "-";
      else if (box.ppr === "-" || box.ppr == null || box.ppr === "") box.ppr = 0;
    }
  }

  const matched = Object.values(boxes).filter((b) => boxPlayed(b)).length;
  return {
    ok: true,
    source: "nflverse",
    status,
    week,
    games: weekGames.length,
    scored: scored.length,
    matched,
    players: boxes,
  };
}

function takeStat(map, keys) {
  for (const key of keys) {
    const v = map[key] ?? map[key.toLowerCase()];
    if (v != null && v !== "") return v;
  }
  return "0";
}

async function espnFetch(url) {
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": UA },
  });
  return res;
}

function espnResultLine(game, teamAbbr) {
  const mine = game.teams.find((t) => t.abbr === teamAbbr);
  const opp = game.teams.find((t) => t.abbr !== teamAbbr);
  if (!mine || !opp) return "-";
  const wl = mine.winner ? "W" : opp.winner ? "L" : "-";
  const vs = mine.home ? `vs ${opp.abbr}` : `at ${opp.abbr}`;
  return `${wl} ${mine.score}-${opp.score} ${vs}`;
}

async function buildEspnWeek(week, sitePlayers, mapping) {
  const params = new URLSearchParams({ seasontype: "2", week: String(week), dates: String(SEASON) });
  const boardRes = await espnFetch(`${ESPN_SCOREBOARD}?${params}`);
  if (!boardRes.ok) return { ok: false, reason: `espn scoreboard ${boardRes.status}` };
  const json = await boardRes.json();
  const games = (json.events || []).map((ev) => {
    const comp = ev.competitions?.[0] || {};
    const teams = (comp.competitors || []).map((c) => ({
      id: c.id,
      home: c.homeAway === "home",
      abbr: c.team?.abbreviation || "",
      score: num(c.score),
      winner: !!c.winner,
    }));
    return { id: ev.id, name: ev.name, status: ev.status?.type?.name || "", teams };
  });
  const byEspn = new Map();
  const byName = new Map();
  for (const p of sitePlayers) {
    byName.set(normName(p.name), p.id);
    for (const eid of p.espnIds || []) byEspn.set(String(eid), p.id);
    const m = mapping.get(p.id);
    if (m?.espnId) byEspn.set(m.espnId, p.id);
  }

  const bucket = {};
  let missed = 0;
  for (const game of games) {
    const res = await espnFetch(`${ESPN_SUMMARY}?event=${game.id}`);
    if (!res.ok) {
      missed++;
      continue;
    }
    const summary = await res.json();
    for (const side of summary.boxscore?.players || []) {
      const teamAbbr = side.team?.abbreviation || "";
      for (const cat of side.statistics || []) {
        const keys = cat.keys || cat.labels || [];
        for (const row of cat.athletes || []) {
          const name = row.athlete?.displayName || row.athlete?.fullName;
          if (!name) continue;
          const espnId = String(row.athlete?.id || "");
          const id = (espnId && byEspn.get(espnId)) || byName.get(normName(name));
          if (!id) continue;
          const map = {};
          (row.stats || []).forEach((val, i) => {
            const k = String(keys[i] || "");
            map[k] = val;
            map[k.toLowerCase()] = val;
          });
          const existing = bucket[id] || {
            result: espnResultLine(game, teamAbbr),
            snaps: 1,
            source: "espn",
            espnId,
            event: game.id,
            ppr: "-",
          };
          const cname = String(cat.name || cat.abbreviation || "").toLowerCase();
          if (cname.includes("pass")) {
            const cmp = takeStat(map, ["completions/passingAttempts", "c/att", "comp/att"]);
            const yds = takeStat(map, ["passingYards", "yds"]);
            const td = takeStat(map, ["passingTouchdowns", "td"]);
            const ints = takeStat(map, ["interceptions", "int"]);
            existing.pass = `${cmp || "-"}${yds ? `, ${yds} yds` : ""}${num(td) ? `, ${td} TD` : ""}${
              num(ints) ? `, ${ints} INT` : ""
            }`;
            existing.ppr = num(existing.ppr) + pprPass(num(yds), num(td), num(ints));
          }
          if (cname.includes("rush")) {
            const att = takeStat(map, ["rushingAttempts", "car", "att"]);
            const yds = takeStat(map, ["rushingYards", "yds"]);
            const td = takeStat(map, ["rushingTouchdowns", "td"]);
            existing.rush = `${att} att, ${yds} yds${num(td) ? `, ${td} TD` : ""}`;
            existing.ppr = num(existing.ppr) + pprRushRec(num(yds), num(td), 0, 0, 0);
          }
          if (cname.includes("receiv")) {
            const rec = takeStat(map, ["receptions", "rec"]);
            const yds = takeStat(map, ["receivingYards", "yds"]);
            const td = takeStat(map, ["receivingTouchdowns", "td"]);
            const tgt = takeStat(map, ["receivingTargets", "tgts", "targets"]);
            existing.tgt = num(tgt);
            existing.rec = num(rec);
            existing.recYds = num(yds);
            existing.recTD = num(td);
            existing.recLine = `${tgt || rec} tgt, ${rec} rec, ${yds} yds, ${td} TD`;
            existing.ppr = num(existing.ppr) + pprRushRec(0, 0, num(rec), num(yds), num(td));
          }
          if (cname.includes("defen") || cname.includes("tackle")) {
            const tot = takeStat(map, ["totalTackles", "tot", "tackles"]);
            const sacks = takeStat(map, ["sacks", "sack"]);
            const pd = takeStat(map, ["passesDefended", "pd", "pdef"]);
            const tfl = takeStat(map, ["tacklesForLoss", "tfl"]);
            const ints = takeStat(map, ["interceptions", "int"]);
            const bits = [];
            if (num(tot)) bits.push(`${tot} tackles`);
            if (num(sacks)) bits.push(`${sacks} sack`);
            if (num(tfl)) bits.push(`${tfl} TFL`);
            if (num(pd)) bits.push(`${pd} PD`);
            if (num(ints)) bits.push(`${ints} INT`);
            existing.def = bits.join(", ") || existing.def || "played";
            existing.tackles = num(tot);
            existing.sacks = num(sacks);
            existing.tfl = num(tfl);
            existing.pd = num(pd);
            existing.defInt = num(ints);
          }
          if (cname.includes("kick") && !cname.includes("return") && !cname.includes("off")) {
            const fg = takeStat(map, ["madeFieldGoals/fieldGoalAttempts", "fg", "fgm/fga"]);
            const xp = takeStat(map, ["madeExtraPoints/extraPointAttempts", "xp", "xpm/xpa"]);
            const long = takeStat(map, ["longFieldGoalMade", "long", "lng"]);
            const fgParts = String(fg).includes("/") ? String(fg).split("/") : ["", ""];
            existing.fgMade = num(fgParts[0]);
            existing.fgAtt = num(fgParts[1]);
            const xpParts = String(xp).includes("/") ? String(xp).split("/") : ["", ""];
            existing.xpMade = num(xpParts[0]);
            existing.xpAtt = num(xpParts[1]);
            const bits = [`${existing.fgMade}/${existing.fgAtt} FG`, `${existing.xpMade}/${existing.xpAtt} XP`];
            if (num(long)) bits.push(`lng ${long}`);
            existing.kick = bits.join(", ");
          }
          if (cname.includes("punt") && !cname.includes("return")) {
            const punts = takeStat(map, ["punts", "punt"]);
            const yds = takeStat(map, ["puntingYards", "puntingYds", "grossPuntingYards", "yds"]);
            const avg = takeStat(map, ["grossAvgPuntYards", "avg", "puntingAverage"]);
            const in20 = takeStat(map, ["puntsInside20", "in20", "inside20"]);
            const longPunt = takeStat(map, ["longPunt", "long", "lng"]);
            const tb = takeStat(map, ["touchbacks", "tb"]);
            const bits = [];
            if (num(punts) && num(yds)) bits.push(`${punts} punts, ${yds} yds`);
            else if (num(punts)) bits.push(`${punts} punts`);
            else if (num(yds)) bits.push(`${yds} yds`);
            if (num(avg)) bits.push(`${avg} avg`);
            if (num(in20)) bits.push(`${in20} in 20`);
            if (num(longPunt)) bits.push(`lng ${longPunt}`);
            if (num(tb)) bits.push(`${tb} TB`);
            if (bits.length) existing.punt = bits.join(", ");
          }
          if (cname.includes("return")) {
            const kr = takeStat(map, ["kickReturns", "kr", "kickReturn"]);
            const kry = takeStat(map, ["kickReturnYards", "kickReturnYds", "yds"]);
            const pr = takeStat(map, ["puntReturns", "pr", "puntReturn"]);
            const pry = takeStat(map, ["puntReturnYards", "puntReturnYds"]);
            const bits = [];
            if (num(kr) && num(kry)) bits.push(`${kr} KR, ${kry} yds`);
            else if (num(kr)) bits.push(`${kr} KR`);
            else if (num(kry)) bits.push(`${kry} KR yds`);
            if (num(pr) && num(pry)) bits.push(`${pr} PR, ${pry} yds`);
            else if (num(pr)) bits.push(`${pr} PR`);
            else if (num(pry)) bits.push(`${pry} PR yds`);
            if (bits.length) existing.ret = bits.join(", ");
          }
          bucket[id] = existing;
        }
      }
    }
  }

  for (const id of Object.keys(bucket)) {
    if (typeof bucket[id].ppr === "number") bucket[id].ppr = +num(bucket[id].ppr).toFixed(1);
  }

  const allFinal = games.length > 0 && games.every((g) => g.status === "STATUS_FINAL");
  for (const p of sitePlayers) {
    if (p.league === "CFL") continue;
    if (!bucket[p.id]) bucket[p.id] = stub();
    const box = bucket[p.id];
    const bye = Boolean(box.result && /^BYE\b/i.test(box.result));
    const played = boxPlayed({ ...box, dnp: false });
    if (bye) {
      box.dnp = false;
      box.ppr = "-";
    } else if (!played) {
      box.dnp = true;
      box.ppr = "-";
    } else if (!skillPos(p.pos)) {
      box.ppr = "-";
    }
  }
  return {
    ok: true,
    source: "espn",
    status: allFinal ? "final" : "provisional",
    week,
    games: games.length,
    missed,
    matched: Object.values(bucket).filter((b) => num(b.snaps) > 0).length,
    players: bucket,
  };
}

async function espnCurrentWeek() {
  const res = await espnFetch(`${ESPN_SCOREBOARD}?seasontype=2`);
  if (!res.ok) throw new Error(`espn current ${res.status}`);
  const json = await res.json();
  let week = Number(json.week?.number) || 0;
  const events = json.events || [];
  const statuses = events.map((e) => e.status?.type?.name || "");
  const allScheduled = events.length > 0 && statuses.every((s) => s === "STATUS_SCHEDULED");
  if (allScheduled && week > MIN_WEEK) week -= 1;
  return week;
}

function writeWeekFile(built) {
  const dir = path.join(root, "data", "weeks", String(SEASON));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${padWeek(built.week)}.json`);
  const payload = {
    week: built.week,
    season: SEASON,
    lastUpdated: new Date().toISOString().slice(0, 10),
    pulledAt: new Date().toISOString(),
    status: built.status,
    source: built.source,
    players: built.players,
  };
  if (fs.existsSync(file)) {
    const prev = JSON.parse(fs.readFileSync(file, "utf8"));
    if (
      JSON.stringify(prev.players) === JSON.stringify(payload.players) &&
      prev.status === payload.status &&
      prev.source === payload.source
    ) {
      return { file, wrote: false };
    }
  }
  fs.writeFileSync(file, JSON.stringify(payload, null, 2) + "\n");
  return { file, wrote: true };
}

function stripStale(sitePlayers) {
  let n = 0;
  for (const p of sitePlayers) {
    const seasonKeys = p.season && typeof p.season === "object" ? Object.keys(p.season).length : 0;
    const fantasyKeys = p.fantasy && typeof p.fantasy === "object" ? Object.keys(p.fantasy).length : 0;
    const weekKeys = p.weeks && typeof p.weeks === "object" ? Object.keys(p.weeks).length : 0;
    if (seasonKeys || fantasyKeys || weekKeys) n++;
    p.season = {};
    p.fantasy = {};
    delete p.weeks;
  }
  return n;
}

function auditGaps(sitePlayers, mapping, bundle, weekDir) {
  const files = fs.existsSync(weekDir)
    ? fs.readdirSync(weekDir).filter((f) => /^\d{2}\.json$/.test(f)).sort()
    : [];
  const byGsis = new Map();
  for (const [id, m] of mapping) if (m.gsisId) byGsis.set(m.gsisId, id);
  const nfl = sitePlayers.filter((p) => (p.league || "NFL") !== "CFL");
  let snapshotMissingPlayer = 0;
  let statsMissingFromSnapshot = 0;
  let rosterActMissingKey = 0;
  let emptyStub = 0;
  const examples = {
    snapshotMissingPlayer: [],
    statsMissingFromSnapshot: [],
    rosterActMissingKey: [],
    emptyStub: [],
  };
  const pushEx = (bucket, item) => {
    if (examples[bucket].length < 16) examples[bucket].push(item);
  };

  for (const file of files) {
    const week = JSON.parse(fs.readFileSync(path.join(weekDir, file), "utf8"));
    const n = week.week;
    const weekStats = bundle.stats.filter(
      (r) => Number(r.week) === n && String(r.season_type || "REG").toUpperCase() === "REG",
    );
    const statsIds = new Set();
    for (const row of weekStats) {
      const id = byGsis.get(row.player_id);
      if (id) statsIds.add(id);
    }
    const rosterAct = new Set();
    for (const row of bundle.rosterWeekly || []) {
      if (Number(row.week) !== n) continue;
      if (String(row.status || "").toUpperCase() !== "ACT") continue;
      const id = byGsis.get(row.player_id || row.gsis_id);
      if (id) rosterAct.add(id);
    }
    for (const p of nfl) {
      const box = week.players?.[p.id];
      if (!box) {
        snapshotMissingPlayer++;
        pushEx("snapshotMissingPlayer", `${p.id} w${n}`);
        if (rosterAct.has(p.id)) {
          rosterActMissingKey++;
          pushEx("rosterActMissingKey", `${p.id} w${n}`);
        }
        continue;
      }
      const bye = Boolean(box.result && /^BYE\b/i.test(box.result));
      const played = boxPlayed(box);
      const stub = !played && !bye && (box.result === "-" || box.result === "—" || !box.result);
      if (stub) {
        emptyStub++;
        pushEx("emptyStub", `${p.id} w${n}`);
      }
      if (statsIds.has(p.id) && !played && !bye) {
        statsMissingFromSnapshot++;
        pushEx("statsMissingFromSnapshot", `${p.id} w${n}`);
      }
    }
  }

  return {
    weekFiles: files.length,
    nflPlayers: nfl.length,
    rosterWeeklyRows: (bundle.rosterWeekly || []).length,
    snapshotMissingPlayer,
    statsMissingFromSnapshot,
    rosterActMissingKey,
    emptyStub,
    examples,
  };
}

function parseArgs(argv) {
  const weeks = [];
  let latest = false;
  let mapOnly = false;
  let all = false;
  let auditOnly = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--week" && argv[i + 1]) {
      weeks.push(Number(argv[++i]));
    } else if (a.startsWith("--week=")) {
      weeks.push(Number(a.slice(7)));
    } else if (a === "--latest") latest = true;
    else if (a === "--map-ids") mapOnly = true;
    else if (a === "--all") all = true;
    else if (a === "--audit-only") auditOnly = true;
  }
  return {
    weeks: weeks.filter((n) => Number.isInteger(n) && n >= MIN_WEEK && n <= MAX_WEEK),
    latest,
    mapOnly,
    all,
    auditOnly,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const playersPath = path.join(root, "data", "players.json");
  const sitePlayers = JSON.parse(fs.readFileSync(playersPath, "utf8"));
  const seasonPath = path.join(root, "data", "season.json");
  const season = JSON.parse(fs.readFileSync(seasonPath, "utf8"));

  console.log("Downloading nflverse stats/players/games/snaps…");
  const bundle = await loadNflverse();
  const { byId, report } = mapRoster(sitePlayers, bundle.nflPlayers);
  const idChanges = applyIds(sitePlayers, byId);
  if (idChanges) {
    fs.writeFileSync(playersPath, JSON.stringify(sitePlayers, null, 2) + "\n");
  }
  console.log(
    `Roster map: ${report.matched.length} matched, ${report.unmatched.length} unmatched, ${report.ambiguous.length} ambiguous, ${idChanges} id fields updated`,
  );
  if (report.unmatched.length) console.log("Unmatched:", report.unmatched);
  if (report.ambiguous.length) console.log("Ambiguous:", report.ambiguous);

  if (args.mapOnly) return;

  const weekDir = path.join(root, "data", "weeks", String(SEASON));
  if (args.auditOnly) {
    const before = auditGaps(sitePlayers, byId, bundle, weekDir);
    console.log("Gap audit (current files):", JSON.stringify(before, null, 2));
    return;
  }

  let weeks = [...args.weeks];
  const nflMax = Math.max(
    0,
    ...bundle.stats
      .filter((r) => String(r.season_type || "REG").toUpperCase() === "REG")
      .map((r) => Number(r.week) || 0),
  );
  if (args.all) {
    weeks = [];
    for (let n = MIN_WEEK; n <= nflMax; n++) weeks.push(n);
  }
  if (args.latest || !weeks.length) {
    let latestWeek = nflMax;
    try {
      const espnWeek = await espnCurrentWeek();
      latestWeek = nflMax || espnWeek;
    } catch (err) {
      console.warn("ESPN current week failed:", err.message);
    }
    if (!latestWeek) {
      console.error("Could not determine latest week");
      process.exit(1);
    }
    weeks = args.latest && args.weeks.length ? [...new Set([...args.weeks, latestWeek])] : [latestWeek];
    if (!args.weeks.length && !args.all) weeks = [latestWeek];
  }

  const before = auditGaps(sitePlayers, byId, bundle, weekDir);
  console.log("Gap audit before:", JSON.stringify(before, null, 2));

  const cacheDir = path.join(root, ".nflverse-cache");
  let puntWeeks = null;
  try {
    puntWeeks = await loadPuntWeeks(SEASON, cacheDir);
    console.log(`PBP punts: ${puntWeeks.size} punters`);
  } catch (err) {
    console.warn(`PBP punts unavailable: ${err.message}`);
  }
  const gsisById = gsisByPlayerId(sitePlayers);

  let wroteAny = false;
  for (const week of weeks) {
    let built = buildNflverseWeek(week, sitePlayers, byId, bundle);
    if (!built.ok) {
      console.log(`Week ${week}: nflverse empty (${built.reason}), falling back to ESPN`);
      built = await buildEspnWeek(week, sitePlayers, byId);
    }
    if (!built.ok) {
      console.error(`Week ${week}: failed (${built.reason})`);
      process.exitCode = 1;
      continue;
    }
    if (puntWeeks) {
      const n = applyPuntsToBoxes(built.players, gsisById, puntsForWeek(puntWeeks, week));
      if (n) console.log(`Week ${week}: applied PBP punts to ${n} boxes`);
    }
    const out = writeWeekFile(built);
    if (out.wrote) wroteAny = true;
    console.log(
      `Week ${week}: source=${built.source} status=${built.status} games=${built.games} matched=${built.matched}${out.wrote ? "" : " (unchanged)"} → ${path.relative(root, out.file)}`,
    );
  }

  const after = auditGaps(sitePlayers, byId, bundle, weekDir);
  console.log("Gap audit after:", JSON.stringify(after, null, 2));
  const stripped = stripStale(sitePlayers);
  if (stripped || idChanges) {
    fs.writeFileSync(playersPath, JSON.stringify(sitePlayers, null, 2) + "\n");
    console.log(`players.json: stripped stale season/fantasy/weeks on ${stripped} rows`);
  }

  const existing = fs
    .readdirSync(path.join(root, "data", "weeks", String(SEASON)))
    .filter((f) => /^\d{2}\.json$/.test(f))
    .map((f) => Number(f.slice(0, 2)));
  const maxWeek = Math.max(0, ...existing);
  const today = new Date().toISOString().slice(0, 10);
  if (season.defaultWeek !== maxWeek || season.weeksInBook !== maxWeek || (wroteAny && season.lastUpdated !== today)) {
    season.defaultWeek = maxWeek;
    season.weeksInBook = maxWeek;
    if (wroteAny) season.lastUpdated = today;
    fs.writeFileSync(seasonPath, JSON.stringify(season, null, 2) + "\n");
    console.log(`season.json defaultWeek=${season.defaultWeek}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
