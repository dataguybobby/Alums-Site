import desksJson from "@/data/desks.json";

export const DESK_SLUGS = desksJson.map((desk) => desk.slug);
export type DeskSlug = (typeof desksJson)[number]["slug"];

export const SCHOOL_IDS = desksJson.map((desk) => desk.id);
export type SchoolId = (typeof desksJson)[number]["id"];

export const SKILL_POSITIONS = ["QB", "RB", "WR", "TE"] as const;
export type SkillPosition = (typeof SKILL_POSITIONS)[number];

export const DEF_POSITIONS = [
  "DL",
  "DE",
  "DT",
  "EDGE",
  "LB",
  "OLB",
  "ILB",
  "DB",
  "CB",
  "S",
  "FS",
  "SS",
] as const;
export type DefPosition = (typeof DEF_POSITIONS)[number];

export const OL_POSITIONS = ["OT", "OL", "G", "C", "OG", "OC"] as const;

export const ST_POSITIONS = ["K", "P", "LS"] as const;
export type StPosition = (typeof ST_POSITIONS)[number];

export type WeekStatus = "final" | "provisional" | "scheduled";

export type WeekBox = {
  result?: string;
  pass?: string;
  rush?: string;
  recLine?: string;
  def?: string;
  olLine?: string;
  kick?: string;
  punt?: string;
  ret?: string;
  st?: string;
  note?: string;
  snaps?: number | string;
  ppr?: number | string;
  tgt?: number;
  rec?: number;
  recYds?: number;
  recTD?: number;
  tackles?: number;
  sacks?: number;
  tfl?: number;
  pd?: number;
  defInt?: number;
  ff?: number;
  qbHits?: number;
  fgMade?: number;
  fgAtt?: number;
  xpMade?: number;
  xpAtt?: number;
  teamScore?: string;
  dnp?: boolean;
  espnId?: string;
  event?: string;
  source?: string;
  rushTD?: number;
};

export type Player = {
  id: string;
  name: string;
  pos: string;
  team: string;
  teamName: string;
  league: string;
  school: SchoolId | string;
  years: number | null;
  draft: string;
  yearsAtSchool: string;
  status: string;
  jersey: string | number;
  featured: boolean;
  fantasyRelevant: boolean;
  roster: string;
  statusLabel: string;
  bio: string;
  espnIds: string[];
  gsisId?: string;
  season: Record<string, number | string | undefined>;
  fantasy: {
    week1PPR?: number;
    proj?: number;
    adp?: string;
    grade?: string;
  };
  weeks?: Record<string, WeekBox>;
};

export type Desk = {
  id: SchoolId | string;
  slug: DeskSlug;
  name: string;
  college?: string;
  channel: string;
  mascot: string;
  university: string;
  href: string;
  live: boolean;
  accent: string;
  bodyClass: string;
  seal: string;
  hasAbout: boolean;
};

export type NewsSource = {
  label: string;
  url: string;
};

export type NewsItem = {
  id: string;
  slug?: string;
  tag: string;
  featured?: boolean;
  title: string;
  dek: string;
  body?: string[];
  time: string;
  published?: string;
  author?: string;
  source?: string;
  photo?: string;
  playerIds: string[];
  school?: string;
  week?: number;
  kind?: "story" | "recap";
  sources?: NewsSource[];
};

export type Prospect = {
  id: string;
  name: string;
  pos: string;
  class: number;
  status: string;
  ht: string;
  wt: string;
  forty: string;
  shuttle?: string;
  vert: string;
  broad: string;
  bench?: string;
  note: string;
};

export type ShopItem = {
  id: string;
  name: string;
  team: string;
  price: string;
  href: string;
  art: string;
};

export type WeekFile = {
  week: number;
  season: number;
  lastUpdated: string | null;
  pulledAt?: string;
  status: WeekStatus | string;
  source: string;
  players: Record<string, WeekBox>;
};

export type EspnWeekPayload = {
  week: number;
  season: number;
  pulledAt: string;
  games: number;
  matched: number;
  missedGames: string[];
  status?: string;
  players: Record<string, WeekBox>;
};
