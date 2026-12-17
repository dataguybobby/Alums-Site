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

function passYds(box) {
  const m = String(box?.pass || "").match(/(\d+)\s*yds/i);
  return m ? Number(m[1]) : 0;
}

function weekPlayed(box) {
  if (!box) return false;
  if (box.result && /^BYE\b/i.test(box.result)) return false;
  if (box.dnp) return false;
  const snaps = Number(box.snaps);
  if (Number.isFinite(snaps) && snaps > 0) return true;
  return Boolean(box.pass || box.rush || box.recLine || box.olLine || box.kick || (box.def && box.def !== "played"));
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
    const lineT = String(box.def || "").match(/(\d+)\s*tackles/);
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

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `ok: ${players.length} players, ${desks.length} desks, weeks 1–${Math.max(...weekNums)} (${weekFiles.length} files)`,
);
