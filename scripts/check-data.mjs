import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = path.join(root, "data");

const desks = JSON.parse(fs.readFileSync(path.join(data, "desks.json"), "utf8"));
const players = JSON.parse(fs.readFileSync(path.join(data, "players.json"), "utf8"));
const season = JSON.parse(fs.readFileSync(path.join(data, "season.json"), "utf8"));

const errors = [];
const deskIds = new Set(desks.map((d) => d.id));
const slugs = new Set(desks.map((d) => d.slug));
if (slugs.size !== 5) errors.push(`expected 5 desks, got ${slugs.size}`);

const ids = new Set();
for (const p of players) {
  if (ids.has(p.id)) errors.push(`duplicate player id ${p.id}`);
  ids.add(p.id);
  if (!deskIds.has(p.school)) errors.push(`${p.id} has unknown school ${p.school}`);
  if (p.team === "WAS" || p.team === "JAC") {
    errors.push(`${p.id} uses ${p.team}; use WSH or JAX`);
  }
  if ((p.league || "NFL") !== "CFL" && !p.gsisId) {
    errors.push(`${p.id} (${p.name}) missing gsisId`);
  }
}
const evan = players.filter((p) => p.name === "Evan Williams");
if (evan.length !== 1) errors.push(`Evan Williams count ${evan.length}, expected 1`);
if (!ids.has("evan-williams")) errors.push("missing evan-williams");
if (ids.has("evanwilliams")) errors.push("legacy evanwilliams id still present");
if (ids.has("williams")) errors.push("legacy williams id still present");

if (!season.defaultWeek) errors.push("season.defaultWeek missing");
if (!season.year) errors.push("season.year missing");

const weekDir = path.join(data, "weeks", String(season.year || 2026));
const weekFiles = fs.existsSync(weekDir)
  ? fs.readdirSync(weekDir).filter((f) => /^\d{2}\.json$/.test(f)).sort()
  : [];
if (!weekFiles.length) errors.push("no week snapshot files");
const weekNums = weekFiles.map((f) => Number(f.slice(0, 2)));
const weeks = [];
for (let n = 1; n <= Math.max(0, ...weekNums); n++) {
  const file = path.join(weekDir, String(n).padStart(2, "0") + ".json");
  if (!fs.existsSync(file)) {
    errors.push(`missing week file ${file}`);
    continue;
  }
  const week = JSON.parse(fs.readFileSync(file, "utf8"));
  if (week.week !== n) errors.push(`week file ${n} has week ${week.week}`);
  if (!week.players || typeof week.players !== "object") errors.push(`week ${n} missing players`);
  if (!week.source) errors.push(`week ${n} missing source`);
  weeks.push(week);
}

function signedYds(text) {
  const m = String(text || "").match(/(-?\d+)\s*yds/i);
  return m ? Number(m[1]) : 0;
}

function unsignedYds(text) {
  const m = String(text || "").match(/(\d+)\s*yds/i);
  return m ? Number(m[1]) : 0;
}

function passYds(box) {
  return signedYds(box?.pass);
}

function loadYearWeeks(year) {
  const dir = path.join(data, "weeks", String(year));
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => /^\d{2}\.json$/.test(name))
    .sort()
    .map((name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")));
}

function rushYdsSum(playerId, year) {
  let total = 0;
  for (const week of loadYearWeeks(year)) {
    const box = week.players?.[playerId];
    if (!weekPlayed(box)) continue;
    total += signedYds(box?.rush);
  }
  return total;
}

function weekPlayed(box) {
  if (!box) return false;
  if (box.result && /^BYE\b/i.test(box.result)) return false;
  if (box.dnp) return false;
  const snaps = Number(box.snaps);
  if (Number.isFinite(snaps) && snaps > 0) return true;
  return Boolean(
    box.pass ||
      box.rush ||
      box.recLine ||
      box.olLine ||
      box.kick ||
      box.punt ||
      box.ret ||
      box.st ||
      (box.def && box.def !== "played"),
  );
}

if (weekPlayed({ result: "BYE", snaps: 31, dnp: false })) {
  errors.push("BYE week with snaps must not count as a game");
}

const nflPlayers = players.filter((p) => (p.league || "NFL") !== "CFL");
for (const p of nflPlayers) {
  let tackles = 0;
  let pass = 0;
  let recYds = 0;
  for (const week of weeks) {
    const box = week.players?.[p.id];
    if (!box) {
      errors.push(`${p.id} missing from week ${week.week} snapshot`);
      continue;
    }
    const lineT = String(box.def || "").match(/(\d+)\s*tackles?\b/i);
    if (lineT && box.tackles != null && Number(box.tackles) !== Number(lineT[1])) {
      errors.push(`${p.id} week ${week.week} tackles ${box.tackles} != def line ${lineT[1]}`);
    }
    if (!weekPlayed(box)) continue;
    tackles += Number(box.tackles) || 0;
    pass += passYds(box);
    recYds += Number(box.recYds) || 0;
  }
  const season = p.season && typeof p.season === "object" ? p.season : {};
  if (season.tackles != null && season.tackles !== "" && Number(season.tackles) !== tackles) {
    errors.push(`${p.id} season.tackles ${season.tackles} != snapshot sum ${tackles}`);
  }
  if (season.passYds != null && season.passYds !== "" && Number(season.passYds) !== pass) {
    errors.push(`${p.id} season.passYds ${season.passYds} != snapshot sum ${pass}`);
  }
  if (season.recYds != null && season.recYds !== "" && Number(season.recYds) !== recYds) {
    errors.push(`${p.id} season.recYds ${season.recYds} != snapshot sum ${recYds}`);
  }
}

const historyPath = path.join(data, "players-history.json");
if (!fs.existsSync(historyPath)) {
  errors.push("missing data/players-history.json");
} else {
  const history = JSON.parse(fs.readFileSync(historyPath, "utf8"));
  const histPlayers = Array.isArray(history.players) ? history.players : [];
  const histIds = new Set(histPlayers.map((p) => p.id));
  const histGsis = new Set();
  const knownIds = new Set([...ids, ...histIds]);
  for (const p of histPlayers) {
    if (!p.id) errors.push("history player missing id");
    if (!p.gsisId) errors.push(`history ${p.id} missing gsisId`);
    if (p.gsisId) {
      if (histGsis.has(p.gsisId)) errors.push(`history duplicate gsisId ${p.gsisId}`);
      histGsis.add(p.gsisId);
    }
    if (!deskIds.has(p.school)) errors.push(`history ${p.id} unknown school ${p.school}`);
    if ((p.league || "NFL") === "CFL") errors.push(`history ${p.id} is CFL`);
    const current = players.find((c) => c.gsisId && c.gsisId === p.gsisId);
    if (current && current.id !== p.id) {
      errors.push(`history ${p.id} gsis ${p.gsisId} collides with current ${current.id}`);
    }
  }

  const expectedWeeks = (year) => (year >= 2021 ? 18 : 17);
  const present = new Set();
  const gamesByPlayerYear = new Map();
  for (let year = 2012; year <= 2025; year++) {
    const dir = path.join(data, "weeks", String(year));
    if (!fs.existsSync(dir)) {
      errors.push(`missing historical weeks dir ${dir}`);
      continue;
    }
    const files = fs.readdirSync(dir).filter((f) => /^\d{2}\.json$/.test(f)).sort();
    const want = expectedWeeks(year);
    for (let n = 1; n <= want; n++) {
      const file = path.join(dir, String(n).padStart(2, "0") + ".json");
      if (!fs.existsSync(file)) {
        errors.push(`missing ${year} week ${n}`);
        continue;
      }
      let week;
      try {
        week = JSON.parse(fs.readFileSync(file, "utf8"));
      } catch (err) {
        errors.push(`${file} parse error: ${err.message}`);
        continue;
      }
      if (week.week !== n) errors.push(`${file} week ${week.week} != ${n}`);
      if (week.season !== year) errors.push(`${file} season ${week.season} != ${year}`);
      if (week.source !== "nflverse") errors.push(`${file} source ${week.source}`);
      if (!week.status) errors.push(`${file} missing status`);
      if (!week.pulledAt) errors.push(`${file} missing pulledAt`);
      if (week.seasonType && week.seasonType !== "REG") errors.push(`${file} seasonType ${week.seasonType}`);
      if (!week.players || typeof week.players !== "object") {
        errors.push(`${file} missing players`);
        continue;
      }
      for (const [pid, box] of Object.entries(week.players)) {
        if (!knownIds.has(pid)) errors.push(`${year} w${n} unknown player id ${pid}`);
        present.add(`${pid}:${year}`);
        if (box && box.result && /^BYE\b/i.test(box.result) && weekPlayed(box)) {
          errors.push(`${year} w${n} ${pid} bye counted as a game`);
        }
        if (weekPlayed(box)) {
          const key = `${pid}:${year}`;
          gamesByPlayerYear.set(key, (gamesByPlayerYear.get(key) || 0) + 1);
        }
      }
    }
    if (files.length < want) errors.push(`${year} has ${files.length} week files, expected ${want}`);
  }
  let pageGames = 0;
  for (const p of histPlayers) {
    for (const season of p.seasons || []) {
      const key = `${p.id}:${season.year}`;
      if (!present.has(key)) {
        errors.push(`${p.id} listed for ${season.year} but missing from snapshots`);
      }
      pageGames += gamesByPlayerYear.get(key) || 0;
    }
  }
  const snapshotGames = [...gamesByPlayerYear.values()].reduce((sum, n) => sum + n, 0);
  if (pageGames !== snapshotGames) {
    errors.push(`past-season page games ${pageGames} != snapshot games ${snapshotGames}`);
  }
  console.log(
    `ok: history ${histPlayers.length} players, seasons 2012–2025, ${snapshotGames} stored games`,
  );
}

const rushExpect = [
  ["benson", 2026, -8],
  ["tez-johnson", 2026, 11],
  ["kaytron-allen", 2026, 115],
  ["herbert", 2020, 234],
  ["legarrette-blount", 2012, 151],
];
for (const [id, year, want] of rushExpect) {
  const got = rushYdsSum(id, year);
  if (got !== want) errors.push(`${id} ${year} rush yds ${got}, expected ${want}`);
}

function countField(year, field) {
  let n = 0;
  for (const week of loadYearWeeks(year)) {
    for (const box of Object.values(week.players || {})) {
      if (box?.[field] && box[field] !== "-" && box[field] !== "—") n += 1;
    }
  }
  return n;
}
for (const year of [2012, 2020, 2025, 2026]) {
  if (countField(year, "kick") < 1) errors.push(`${year} has no stored kick lines`);
  if (countField(year, "ret") < 1) errors.push(`${year} has no stored return lines`);
  if (countField(year, "punt") < 1) errors.push(`${year} has no stored punt lines`);
}
const reichardKickWeeks = loadYearWeeks(2026).filter((week) => week.players?.["will-reichard"]?.kick).length;
if (reichardKickWeeks < 1) errors.push("will-reichard 2026 missing kick lines");
const johnstonPuntWeeks = loadYearWeeks(2026).filter((week) => week.players?.["cameron-johnston"]?.punt).length;
if (johnstonPuntWeeks < 1) errors.push("cameron-johnston 2026 missing punt lines");

let flippedNegatives = 0;
for (let year = 2012; year <= 2026; year++) {
  for (const week of loadYearWeeks(year)) {
    for (const [pid, box] of Object.entries(week.players || {})) {
      for (const field of ["pass", "rush", "recLine", "ret"]) {
        const text = String(box?.[field] || "");
        if (!text) continue;
        const tokens = text.match(/-?\d+\s*yds/gi) || [];
        for (const token of tokens) {
          if (!token.startsWith("-")) continue;
          flippedNegatives += 1;
          const parsed = signedYds(token);
          if (parsed >= 0) {
            errors.push(`${year} w${week.week} ${pid} ${field} "${token}" negative yards summed as ${parsed}`);
          }
          if (unsignedYds(token) > 0 && parsed >= 0) {
            errors.push(`${year} w${week.week} ${pid} ${field} "${token}" lost its minus`);
          }
        }
      }
    }
  }
}
if (flippedNegatives < 1) errors.push("expected stored negative yardage in week boxes");

const historyPlayers = fs.existsSync(historyPath)
  ? JSON.parse(fs.readFileSync(historyPath, "utf8")).players || []
  : [];
function lastSeason(id) {
  const row = historyPlayers.find((p) => p.id === id);
  return row?.seasons?.[row.seasons.length - 1];
}
const snyderLast = lastSeason("adam-snyder");
if (!snyderLast || snyderLast.year !== 2014 || snyderLast.teams[snyderLast.teams.length - 1] !== "NYG") {
  errors.push(`adam-snyder last season ${JSON.stringify(snyderLast)}`);
}
const blountLast = lastSeason("legarrette-blount");
if (!blountLast || blountLast.year !== 2018 || blountLast.teams[blountLast.teams.length - 1] !== "DET") {
  errors.push(`legarrette-blount last season ${JSON.stringify(blountLast)}`);
}

const smithLast = lastSeason("christopher-smith");
if (!smithLast || smithLast.year !== 2025 || smithLast.teams[smithLast.teams.length - 1] !== "NYJ") {
  errors.push(`christopher-smith last season ${JSON.stringify(smithLast)}`);
}
const lastLaExpect = [
  ["carson-tinker", 2023],
  ["grant-haley", 2022],
  ["miller-forristall", 2024],
  ["sony-michel", 2023],
  ["taron-vincent", 2023],
  ["tyrique-mcghee", 2020],
];
for (const [id, year] of lastLaExpect) {
  const last = lastSeason(id);
  const team = last?.teams?.[last.teams.length - 1];
  if (!last || last.year !== year || team !== "LA") {
    errors.push(`${id} last season ${JSON.stringify(last)}, expected ${year} LA`);
  }
}
for (const p of historyPlayers) {
  for (const season of p.seasons || []) {
    const teams = season.teams || [];
    if (teams.includes("LA") && teams.includes("LAC")) {
      errors.push(`${p.id} ${season.year} has both LA and LAC: ${teams.join("/")}`);
    }
    if (teams.includes("LA") && season.year < 2016) {
      errors.push(`${p.id} ${season.year} uses LA before the Rams' Los Angeles move`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `ok: ${players.length} players, ${desks.length} desks, weeks 1–${Math.max(...weekNums)} (${weekFiles.length} files)`,
);
