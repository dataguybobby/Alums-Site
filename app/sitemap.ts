import type { MetadataRoute } from "next";
import { desks } from "@/lib/desks";
import { playersForSchool } from "@/lib/players";
import { SITE_URL } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import { deskHref, playerHref } from "@/lib/desks";

const PAGES = ["", "roster", "stats", "news", "draft", "shop"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "hourly", priority: 1 },
  ];
  for (const desk of desks) {
    const slug = desk.slug as DeskSlug;
    for (const page of PAGES) {
      entries.push({
        url: `${SITE_URL}${deskHref(slug, page || undefined)}`,
        lastModified: now,
        changeFrequency: "hourly",
        priority: page ? 0.7 : 0.9,
      });
    }
    if (desk.hasAbout) {
      entries.push({
        url: `${SITE_URL}${deskHref(slug, "about")}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.4,
      });
    }
    for (const p of playersForSchool(desk.id)) {
      entries.push({
        url: `${SITE_URL}${playerHref(slug, p.id)}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
  }
  return entries;
}
