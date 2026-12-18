/**
 * School list for snapshot/history scripts. Adding a desk to data/desks.json
 * is enough for college matching — keep `college` equal to the nflverse
 * `college_name` token (e.g. "Ohio State", "Penn State").
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const desks = JSON.parse(fs.readFileSync(path.join(root, "data", "desks.json"), "utf8"));

export const COLLEGE = Object.fromEntries(desks.map((desk) => [desk.id, desk.college || desk.name]));
export const SCHOOLS = Object.fromEntries(desks.map((desk) => [desk.college || desk.name, desk.id]));
export const SCHOOL_NAMES = new Set(Object.keys(SCHOOLS));
export const SCHOOL_IDS = desks.map((desk) => desk.id);

export function emptySchoolCounts() {
  return Object.fromEntries(SCHOOL_IDS.map((id) => [id, { current: 0, former: 0 }]));
}
