import type { MetadataRoute } from "next";
import { desks, deskHref, playerHref, weekHref } from "@/lib/desks";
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
    if (desk.hasAbout) {
      entries.push({
        url: `${SITE_URL}${deskHref(slug, "about")}`,
        lastModified: snapshot,
        changeFrequency: "monthly",
        priority: 0.4,
      });
    }
    for (const week of weeks) {
      const file = getStaticWeek(week);
      entries.push({
        url: `${SITE_URL}${weekHref(slug, week)}`,
        lastModified: stamp(file?.lastUpdated, snapshot),
        changeFrequency: "weekly",
        priority: 0.65,
      });
    }
    for (const p of playersForSchool(desk.id)) {
      if ((p.league || "NFL") === "CFL") continue;
      entries.push({
        url: `${SITE_URL}${playerHref(slug, p.id)}`,
        lastModified: snapshot,
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
  }
  return entries;
}
