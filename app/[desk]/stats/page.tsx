import { notFound } from "next/navigation";
import { DeskHero } from "@/components/DeskHero";
import { JsonLd } from "@/components/JsonLd";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatsBoards } from "@/components/StatsBoards";
import { StatsUpdated } from "@/components/StatsUpdated";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { parseBoardView } from "@/lib/nav";
import { SEASON_YEAR } from "@/lib/site";
import { playersForSchool } from "@/lib/players";
import { deskBreadcrumb, deskStatsH1, deskStatsTitle, pageMetadata } from "@/lib/seo";
import {
  availableWeeks,
  boxesForSeasonSoFar,
  boxesForWeek,
  latestSnapshotUpdated,
  parseWeekParam,
  resolveDefaultWeek,
} from "@/lib/weeks";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string }>;
}): Promise<Metadata> {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) return {};
  const desk = requireDesk(slug);
  return pageMetadata(
    deskStatsTitle(desk),
    `Week-by-week box scores for ${desk.name} alumni in the NFL.`,
    deskHref(desk.slug as DeskSlug, "stats"),
  );
}

export default async function StatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ desk: string }>;
  searchParams: Promise<{ week?: string; view?: string }>;
}) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const query = await searchParams;
  const weeks = await availableWeeks();
  const fallback = await resolveDefaultWeek();
  const selectedWeek = parseWeekParam(query.week, fallback.week, weeks);
  const seasonView = parseBoardView(query.view) === "season";
  const players = playersForSchool(desk.id);
  const packed = seasonView ? null : await boxesForWeek(selectedWeek);
  const boxes = seasonView ? await boxesForSeasonSoFar(weeks) : packed?.boxes || {};
  const lastUpdated = packed?.lastUpdated ?? latestSnapshotUpdated();

  return (
    <>
      <JsonLd data={deskBreadcrumb(desk, { name: "Stats", path: deskHref(deskSlug, "stats") })} />
      <main>
        <DeskHero desk={desk} h1={deskStatsH1(desk)} />
        <section className="section">
          <div className="wrap">
            <SeasonPicker deskSlug={deskSlug} year={SEASON_YEAR} page="stats" />
            <div className="section-head">
              <div>
                <h2>Stats</h2>
                <p>Pick a week, then a position. PPR is skill-position scoring only. No projections.</p>
                <StatsUpdated
                  iso={lastUpdated}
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
              seasonHref={`${deskHref(deskSlug, "stats")}?view=season`}
              seasonSelected={seasonView}
              seasonLabel="Season so far"
              boardTitle={seasonView ? `${SEASON_YEAR} season so far` : undefined}
            />
          </div>
        </section>
      </main>
    </>
  );
}
