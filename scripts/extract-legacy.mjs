/**
 * One-time extract of the retired vanilla JS data files into typed JSON.
 * The JS sources lived at js/*.js on the pre-Next.js main branch.
 * Run from a checkout that still has those files: node scripts/extract-legacy.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "data");

function load(file, sandbox) {
  const code = fs.readFileSync(path.join(root, file), "utf8");
  vm.runInContext(code, sandbox, { filename: file });
}

function makeSandbox() {
  const noop = () => {};
  const sandbox = {
    console,
    location: { pathname: "/", href: "http://localhost/" },
    addEventListener: noop,
    document: {
      readyState: "complete",
      dispatchEvent: noop,
      addEventListener: noop,
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
    },
  };
  sandbox.window = sandbox;
  sandbox.FLOCK = {};
  sandbox.window.FLOCK = sandbox.FLOCK;
  vm.createContext(sandbox);
  return sandbox;
}

const sandbox = makeSandbox();
load("js/data.js", sandbox);
load("js/dictionary.js", sandbox);
load("js/channels.js", sandbox);
load("js/alumni.js", sandbox);

const weekMeta = {};
const weekPlayers = {};
for (let n = 1; n <= 10; n++) {
  load(`js/week${n}.js`, sandbox);
  weekMeta[n] = {
    week: n,
    season: 2026,
    lastUpdated: sandbox.FLOCK.meta?.lastUpdated ?? null,
    status: n === 10 ? "provisional" : "final",
    source: "espn-hand-stamp",
  };
  const players = {};
  for (const p of sandbox.FLOCK.players || []) {
    const box = p.weeks?.[n];
    if (box && (box.snaps || box.result || box.ppr != null)) {
      players[p.id] = { ...box };
    }
  }
  weekPlayers[n] = players;
}

const FLOCK = sandbox.FLOCK;

const SCHOOL_SLUG = {
  oregon: "producks",
  alabama: "protide",
  ohiostate: "probucks",
  georgia: "prodawgs",
  pennstate: "prolions",
};

const SCHOOL_ACCENT = {
  oregon: "#154733",
  alabama: "#9E1B32",
  ohiostate: "#BA0C2F",
  georgia: "#BA0C2F",
  pennstate: "#041E42",
};

const SCHOOL_BODY = {
  oregon: "channel",
  alabama: "channel tide",
  ohiostate: "channel bucks",
  georgia: "channel dawgs",
  pennstate: "channel lions",
};

const desks = (FLOCK.schools || [])
  .filter((s) => SCHOOL_SLUG[s.id])
  .map((s) => ({
    id: s.id,
    slug: SCHOOL_SLUG[s.id],
    name: s.name,
    channel: s.channel,
    href: `/${SCHOOL_SLUG[s.id]}/`,
    live: true,
    accent: SCHOOL_ACCENT[s.id],
    bodyClass: SCHOOL_BODY[s.id],
    seal: `/${SCHOOL_SLUG[s.id]}-seal.webp`,
    hasAbout: s.id === "oregon",
  }));

const byId = new Map();
for (const p of FLOCK.players || []) {
  if (p.id === "williams") {
    p.canonicalId = "evanwilliams";
  }
  const id = p.id === "williams" ? "evanwilliams" : p.id;
  const existing = byId.get(id);
  if (!existing) {
    byId.set(id, { ...p, id });
  } else {
    byId.set(id, {
      ...existing,
      ...p,
      id,
      weeks: { ...(existing.weeks || {}), ...(p.weeks || {}) },
      bio: existing.bio || p.bio,
      draft: existing.draft && existing.draft !== "—" ? existing.draft : p.draft,
      years: existing.years || p.years,
      status: existing.status || p.status,
      featured: existing.featured || p.featured,
      fantasyRelevant: existing.fantasyRelevant || p.fantasyRelevant,
      fantasy: { ...(p.fantasy || {}), ...(existing.fantasy || {}) },
      season: { ...(p.season || {}), ...(existing.season || {}) },
    });
  }
}

// Dictionary overlay for Oregon roster flags
for (const d of FLOCK.dictionary || []) {
  const p = byId.get(d.id);
  if (!p) {
    byId.set(d.id, {
      id: d.id,
      name: d.name,
      pos: d.pos,
      team: d.team,
      teamName: d.teamName,
      league: "NFL",
      school: "oregon",
      jersey: d.jersey,
      yearsAtOregon: d.yearsAtOregon,
      roster: d.roster,
      statusLabel: d.statusLabel,
      featured: false,
      fantasyRelevant: ["QB", "RB", "WR", "TE"].includes(d.pos) && d.roster === "active",
      weeks: {},
      season: {},
      fantasy: {},
    });
  } else {
    p.roster = d.roster;
    p.statusLabel = d.statusLabel;
    p.team = d.team;
    p.teamName = d.teamName;
    p.pos = p.pos || d.pos;
    p.school = p.school || "oregon";
    p.jersey = p.jersey ?? d.jersey;
    p.yearsAtOregon = p.yearsAtOregon || d.yearsAtOregon;
  }
}

function stripBox(box) {
  if (!box || typeof box !== "object") return {};
  const out = { ...box };
  delete out.espnId;
  return out;
}

const players = [...byId.values()].map((p) => {
  const weeks = {};
  for (let n = 1; n <= 10; n++) {
    const box = weekPlayers[n][p.id] || (p.id === "evanwilliams" ? weekPlayers[n].williams : null) || p.weeks?.[n];
    if (box) weeks[String(n)] = stripBox(box);
  }
  const espnIds = new Set();
  for (const box of Object.values(weeks)) {
    if (box.espnId) espnIds.add(String(box.espnId));
  }
  return {
    id: p.id,
    name: p.name,
    pos: p.pos,
    team: p.team,
    teamName: p.teamName,
    league: p.league || "NFL",
    school: p.school || "oregon",
    years: p.years ?? null,
    draft: p.draft || "—",
    yearsAtSchool: p.yearsAtOregon && p.yearsAtOregon !== "—" ? p.yearsAtOregon : p.yearsAtSchool || "",
    status: p.status || p.statusLabel || "",
    jersey: p.jersey ?? "",
    featured: !!p.featured,
    fantasyRelevant: !!p.fantasyRelevant,
    roster: p.roster || (p.league === "CFL" ? "cfl" : "active"),
    statusLabel: p.statusLabel || p.status || "",
    bio: p.bio || "",
    espnIds: [...espnIds],
    season: p.season || {},
    fantasy: p.fantasy || {},
    weeks,
  };
});

players.sort((a, b) => a.name.localeCompare(b.name));

const news = (FLOCK.news || []).map((n) => ({
  ...n,
  playerIds: (n.playerIds || []).map((id) => (id === "williams" ? "evanwilliams" : id)),
  school: "oregon",
}));

const season = {
  year: 2026,
  brand: "The Alums",
  tagline: "Whose alumni won Sunday?",
  defaultWeek: 10,
  weeksInBook: 10,
  lastUpdated: weekMeta[10].lastUpdated,
};

fs.mkdirSync(path.join(outDir, "weeks", "2026"), { recursive: true });
fs.writeFileSync(path.join(outDir, "desks.json"), JSON.stringify(desks, null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "players.json"), JSON.stringify(players, null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "news.json"), JSON.stringify(news, null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "prospects.json"), JSON.stringify(FLOCK.prospects || [], null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "shop.json"), JSON.stringify(FLOCK.shopItems || [], null, 2) + "\n");
fs.writeFileSync(path.join(outDir, "season.json"), JSON.stringify(season, null, 2) + "\n");
for (let n = 1; n <= 10; n++) {
  const payload = {
    ...weekMeta[n],
    players: weekPlayers[n],
  };
  // remap williams -> evanwilliams if needed
  if (payload.players.williams && !payload.players.evanwilliams) {
    payload.players.evanwilliams = payload.players.williams;
  }
  delete payload.players.williams;
  fs.writeFileSync(
    path.join(outDir, "weeks", "2026", String(n).padStart(2, "0") + ".json"),
    JSON.stringify(payload, null, 2) + "\n",
  );
}

const counts = {};
for (const p of players) {
  counts[p.school] = (counts[p.school] || 0) + 1;
}
console.log("players", players.length, counts);
console.log("desks", desks.map((d) => d.slug).join(", "));
console.log("weeks", Object.fromEntries([...Array(10)].map((_, i) => [i + 1, Object.keys(weekPlayers[i + 1]).length])));
console.log("news", news.length, "prospects", (FLOCK.prospects || []).length);
console.log("wrote", outDir);
