import newsJson from "@/data/news.json";
import playersJson from "@/data/players.json";
import prospectsJson from "@/data/prospects.json";
import shopJson from "@/data/shop.json";
import type { NewsItem, Player, Prospect, ShopItem } from "./types";

export const allPlayers = playersJson as Player[];
export const allNews = newsJson as NewsItem[];
export const allProspects = prospectsJson as Prospect[];
export const shopItems = shopJson as ShopItem[];

export function playersForSchool(schoolId: string): Player[] {
  return allPlayers.filter((p) => (p.school || "oregon") === schoolId);
}

export function getPlayer(id: string): Player | undefined {
  return allPlayers.find((p) => p.id === id);
}

export function deskCounts(schoolId: string) {
  const rows = playersForSchool(schoolId).filter((p) => (p.league || "NFL") !== "CFL");
  const active = rows.filter((p) => p.roster === "active").length;
  const practice = rows.filter((p) => p.roster === "practice").length;
  const reserve = rows.filter((p) => p.roster === "ir" || p.roster === "pup").length;
  const skill = rows.filter((p) => ["QB", "RB", "WR", "TE"].includes(p.pos)).length;
  return { active, practice, reserve, skill, total: rows.length };
}

export function newsForSchool(schoolId: string): NewsItem[] {
  const ids = new Set(playersForSchool(schoolId).map((p) => p.id));
  return allNews.filter((n) => {
    if (n.school && n.school === schoolId) {
      if (!n.playerIds.length) return schoolId === "oregon";
      return n.playerIds.some((id) => ids.has(id));
    }
    return n.playerIds.some((id) => ids.has(id));
  });
}

export function newsForPlayer(id: string): NewsItem[] {
  return allNews.filter((n) => n.playerIds.includes(id));
}
