import { desks, deskHref, weekHref } from "@/lib/desks";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SEASON_YEAR } from "@/lib/site";
import { staticWeekNumbers } from "@/lib/weeks";
import type { DeskSlug } from "@/lib/types";

export const revalidate = 3600;

export function GET() {
  const weeks = staticWeekNumbers();
  const latest = weeks.length ? Math.max(...weeks) : 0;
  const lines = [
    `# ${SITE_NAME}`,
    "",
    SITE_DESCRIPTION,
    "",
    `${SITE_NAME} tracks each school's alumni in the NFL. One desk per college tree, with week boards, player files, and PPR from stored boxes.`,
    "",
    "## Data sources and cadence",
    "",
    "- Completed weeks are snapshotted from nflverse (https://github.com/nflverse/nflverse-data) on Tuesday and Friday.",
    "- The live / in-progress week is filled from ESPN public scoreboard APIs.",
    `- Season on file: ${SEASON_YEAR}. Completed snapshot weeks: ${weeks.join(", ") || "none"}. Latest snapshot week: ${latest || "—"}.`,
    "",
    "## Desks",
    "",
  ];
  for (const desk of desks) {
    const slug = desk.slug as DeskSlug;
    lines.push(`- ${desk.channel} (${desk.name} ${desk.mascot}): ${SITE_URL}${deskHref(slug)}`);
    lines.push(`  Players: ${SITE_URL}${deskHref(slug, "roster")}`);
    lines.push(`  Stats: ${SITE_URL}${deskHref(slug, "stats")}`);
    lines.push(`  News: ${SITE_URL}${deskHref(slug, "news")}`);
    lines.push(`  Draft: ${SITE_URL}${deskHref(slug, "draft")}`);
    if (desk.hasAbout) lines.push(`  About: ${SITE_URL}${deskHref(slug, "about")}`);
    if (latest) lines.push(`  Latest recap: ${SITE_URL}${weekHref(slug, latest)}`);
  }
  lines.push("", "## Network", "", `- Home: ${SITE_URL}/`, `- Sitemap: ${SITE_URL}/sitemap.xml`, "");
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
