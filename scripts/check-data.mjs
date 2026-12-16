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
  if ((p.league || "NFL") !== "CFL" && !p.gsisId) {
    errors.push(`${p.id} (${p.name}) missing gsisId`);
  }
}
const evan = players.filter((p) => p.name === "Evan Williams");
if (evan.length !== 1) errors.push(`Evan Williams count ${evan.length}, expected 1`);
if (!ids.has("evanwilliams")) errors.push("missing evanwilliams");
if (ids.has("williams")) errors.push("legacy williams id still present");

if (!season.defaultWeek) errors.push("season.defaultWeek missing");
if (!season.year) errors.push("season.year missing");

const weekDir = path.join(data, "weeks", String(season.year || 2026));
const weekFiles = fs.existsSync(weekDir)
  ? fs.readdirSync(weekDir).filter((f) => /^\d{2}\.json$/.test(f)).sort()
  : [];
if (!weekFiles.length) errors.push("no week snapshot files");
const weekNums = weekFiles.map((f) => Number(f.slice(0, 2)));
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
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `ok: ${players.length} players, ${desks.length} desks, weeks 1–${Math.max(...weekNums)} (${weekFiles.length} files)`,
);
