import type { MetadataRoute } from "next";
import { desks, deskHref, playerHref, playerSeasonHref, weekHref } from "@/lib/desks";
import { allHistoryPlayers, PAST_YEARS, seasonWeekNumbers, type HistoryPlayer } from "@/lib/history";
import { editorialNews, newsArticleHref, newsForDesk } from "@/lib/news";
import { playersForSchool } from "@/lib/players";
import { SITE_URL } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import { getStaticWeek, latestSnapshotUpdated, staticWeekNumbers } from "@/lib/weeks";

function stamp(iso: string | null | undefined, fallback: Date): Date {
  if (!iso) return fallback;
  const date = new Date(iso.includes("T") ? iso : `${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const snapshot = stamp(latestSnapshotUpdated(), new Date());
  const weeks = staticWeekNumbers();
  const historyBySchool = new Map<string, HistoryPlayer[]>();
  for (const player of allHistoryPlayers()) {
    const list = historyBySchool.get(player.school) || [];
    list.push(player);
    historyBySchool.set(player.school, list);
  }
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: snapshot, changeFrequency: "hourly", priority: 1 },
  ];
  for (const desk of desks) {
    const slug = desk.slug as DeskSlug;
    entries.push({
      url: `${SITE_URL}${deskHref(slug)}`,
      lastModified: snapshot,
      changeFrequency: "hourly",
      priority: 0.9,
    });
    for (const page of ["roster", "stats", "draft"] as const) {
      entries.push({
        url: `${SITE_URL}${deskHref(slug, page)}`,
        lastModified: snapshot,
        changeFrequency: page === "stats" ? "hourly" : "daily",
        priority: 0.7,
      });
    }
    const deskNews = newsForDesk(desk.id);
    if (deskNews.length) {
      entries.push({
        url: `${SITE_URL}${deskHref(slug, "news")}`,
        lastModified: snapshot,
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
    for (const story of editorialNews().filter((item) => item.school === desk.id && item.slug)) {
      entries.push({
        url: `${SITE_URL}${newsArticleHref(slug, story)}`,
        lastModified: stamp(story.published, snapshot),
        changeFrequency: "weekly",
        priority: 0.55,
      });
    }
    entries.push({
      url: `${SITE_URL}${deskHref(slug, "about")}`,
      lastModified: snapshot,
      changeFrequency: "monthly",
      priority: 0.4,
    });
    for (const week of weeks) {
      const file = getStaticWeek(week);
      entries.push({
        url: `${SITE_URL}${weekHref(slug, week)}`,
        lastModified: stamp(file?.lastUpdated, snapshot),
        changeFrequency: "weekly",
        priority: 0.65,
      });
    }
    const currentIds = new Set<string>();
    for (const p of playersForSchool(desk.id)) {
      if ((p.league || "NFL") === "CFL") continue;
      currentIds.add(p.id);
      entries.push({
        url: `${SITE_URL}${playerHref(slug, p.id)}`,
        lastModified: snapshot,
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
    for (const player of historyBySchool.get(desk.id) || []) {
      if (!currentIds.has(player.id)) {
        entries.push({
          url: `${SITE_URL}${playerHref(slug, player.id)}`,
          lastModified: snapshot,
          changeFrequency: "weekly",
          priority: 0.5,
        });
      }
      for (const season of player.seasons) {
        entries.push({
          url: `${SITE_URL}${playerSeasonHref(slug, player.id, season.year)}`,
          lastModified: snapshot,
          changeFrequency: "yearly",
          priority: 0.4,
        });
      }
    }
    for (const year of PAST_YEARS) {
      entries.push({
        url: `${SITE_URL}${deskHref(slug, undefined, year)}`,
        lastModified: snapshot,
        changeFrequency: "yearly",
        priority: 0.55,
      });
      entries.push({
        url: `${SITE_URL}${deskHref(slug, "roster", year)}`,
        lastModified: snapshot,
        changeFrequency: "yearly",
        priority: 0.45,
      });
      entries.push({
        url: `${SITE_URL}${deskHref(slug, "stats", year)}`,
        lastModified: snapshot,
        changeFrequency: "yearly",
        priority: 0.45,
      });
      for (const week of seasonWeekNumbers(year)) {
        entries.push({
          url: `${SITE_URL}${weekHref(slug, week, year)}`,
          lastModified: snapshot,
          changeFrequency: "yearly",
          priority: 0.4,
        });
      }
    }
  }
  return entries;
}
