import { notFound, redirect } from "next/navigation";
import { DeskHero } from "@/components/DeskHero";
import { JsonLd } from "@/components/JsonLd";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatsBoards } from "@/components/StatsBoards";
import { StatsUpdated } from "@/components/StatsUpdated";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import {
  allSeasonParams,
  getSeasonWeek,
  latestSeasonWeek,
  parseSeasonYear,
  playersForSchoolSeason,
  seasonBoxes,
  seasonToDateBoxes,
  seasonWeekNumbers,
} from "@/lib/history";
import { parseBoardView } from "@/lib/nav";
import { deskBreadcrumb, deskStatsH1, deskStatsTitle, pageMetadata } from "@/lib/seo";
import { parseWeekParam } from "@/lib/weeks";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";


export function generateStaticParams() {
  return allSeasonParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; year: string }>;
}): Promise<Metadata> {
  const { desk: slug, year: raw } = await params;
  const year = parseSeasonYear(raw);
  if (!isDeskSlug(slug) || year == null) return {};
  const desk = requireDesk(slug);
  return pageMetadata(
    deskStatsTitle(desk, year),
    `${year} week-by-week box scores for ${desk.name} alumni in the NFL.`,
    deskHref(desk.slug as DeskSlug, "stats", year),
  );
}

export default async function PastStatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ desk: string; year: string }>;
  searchParams: Promise<{ week?: string; view?: string }>;
}) {
  const { desk: slug, year: raw } = await params;
  if (!isDeskSlug(slug)) notFound();
  const year = parseSeasonYear(raw);
  if (year == null) notFound();
  if (year === SEASON_YEAR) redirect(deskHref(slug, "stats"));
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const query = await searchParams;
  const weeks = seasonWeekNumbers(year);
  const fallback = latestSeasonWeek(year);
  const selectedWeek = parseWeekParam(query.week, fallback, weeks);
  const seasonView = parseBoardView(query.view) === "season";
  const players = playersForSchoolSeason(desk.id, year);
  const boxes = seasonView ? seasonToDateBoxes(year) : seasonBoxes(year, selectedWeek);
  const file = getSeasonWeek(year, selectedWeek);

  return (
    <>
      <JsonLd data={deskBreadcrumb(desk, { name: "Stats", path: deskHref(deskSlug, "stats", year) }, year)} />
      <main>
        <DeskHero desk={desk} h1={deskStatsH1(desk, year)} homeHref={deskHref(deskSlug, undefined, year)} />
        <section className="section">
          <div className="wrap">
            <SeasonPicker deskSlug={deskSlug} year={year} page="stats" />
            <div className="section-head">
              <div>
                <h2>Stats</h2>
                <p>Pick a week, then a position. PPR is skill-position scoring only. No projections.</p>
                <StatsUpdated
                  iso={file?.lastUpdated ?? null}
                  caption={seasonView ? "Season snapshots through" : "Week snapshot"}
                />
              </div>
            </div>
            <StatsBoards
              players={players}
              boxes={boxes}
              weeks={weeks}
              selectedWeek={selectedWeek}
              deskSlug={deskSlug}
              statsHref={deskHref(deskSlug, "stats", year)}
              seasonHref={`${deskHref(deskSlug, "stats", year)}?view=season`}
              seasonSelected={seasonView}
              seasonLabel="Total season"
              boardTitle={seasonView ? `${year} season totals` : undefined}
            />
          </div>
        </section>
      </main>
    </>
  );
}
