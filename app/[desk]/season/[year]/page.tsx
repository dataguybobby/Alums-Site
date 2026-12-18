import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { HouseAd } from "@/components/HouseAd";
import { JsonLd } from "@/components/JsonLd";
import { Seal } from "@/components/Seal";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatsUpdated } from "@/components/StatsUpdated";
import { WeekBoard } from "@/components/WeekBoard";
import { WeekToggle } from "@/components/WeekToggle";
import { deskSeasonSummary, deskWeekSummary } from "@/lib/board";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import {
  allSeasonParams,
  deskSeasonCounts,
  getSeasonWeek,
  latestSeasonWeek,
  parseSeasonYear,
  playersForSchoolSeason,
  seasonBoxes,
  seasonToDateBoxes,
  seasonWeekNumbers,
} from "@/lib/history";
import { parseBoardView } from "@/lib/nav";
import { deskBreadcrumb, deskHomeH1, deskHomeTitle, deskWeekPath, pageMetadata } from "@/lib/seo";
import { SEASON_YEAR } from "@/lib/site";
import { parseWeekParam } from "@/lib/weeks";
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
    deskHomeTitle(desk, year),
    `${year} Sunday board for ${desk.name} alumni in the NFL.`,
    deskHref(desk.slug as DeskSlug, undefined, year),
  );
}

export default async function PastDeskHomePage({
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
  if (year === SEASON_YEAR) redirect(deskHref(slug));
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const weeks = seasonWeekNumbers(year);
  const query = await searchParams;
  const fallbackWeek = latestSeasonWeek(year);
  const week = parseWeekParam(query.week, fallbackWeek, weeks);
  const seasonView = parseBoardView(query.view) === "season";
  const file = getSeasonWeek(year, week);
  const boxes = seasonView ? seasonToDateBoxes(year) : seasonBoxes(year, week);
  const players = playersForSchoolSeason(desk.id, year);
  const counts = deskSeasonCounts(players);
  const summary = seasonView
    ? deskSeasonSummary(desk.name, year, false, players, boxes)
    : deskWeekSummary(desk.name, week, players, boxes);

  return (
    <>
      <JsonLd data={deskBreadcrumb(desk, undefined, year)} />
      <main>
        <section className="hero compact">
          <div className="wrap hero-brand">
            <div className="hero-title">
              <Seal src={desk.seal} alt="" size={88} className="hero-seal" priority />
              <h1>{deskHomeH1(desk, year)}</h1>
            </div>
            <div className="hero-row">
              <p className="lede">
                Stored {year} numbers for {desk.name} alumni who were on an NFL roster that season.
              </p>
              <div className="hero-stats">
                <div className="stat">
                  <b>{counts.active}</b>
                  <span>On 53-man rosters</span>
                </div>
                <div className="stat">
                  <b>{counts.practice}</b>
                  <span>Practice squad</span>
                </div>
                <div className="stat">
                  <b>{counts.reserve}</b>
                  <span>IR / reserve</span>
                </div>
              </div>
            </div>
          </div>
        </section>
        <HouseAd
          kicker="House ad"
          line={`${year} is posted — flip the board for every ${desk.name} alum.`}
          href={deskHref(deskSlug, "stats", year)}
          cta="Open the board"
        />
        <section className="section">
          <div className="wrap">
            <SeasonPicker deskSlug={deskSlug} year={year} />
            <div className="section-head">
              <div>
                <h2>{seasonView ? `${year} season totals` : `Week ${week} board`}</h2>
                <p className="lede-summary">{summary}</p>
                <StatsUpdated
                  iso={file?.lastUpdated ?? null}
                  caption={seasonView ? "Season snapshots through" : "Week snapshot"}
                />
                <p>Result, line, and PPR from the stored {year} snapshots. A bye is never a game.</p>
              </div>
              <Link className="more" href={deskHref(deskSlug, "stats", year)}>
                Full stats →
              </Link>
            </div>
            <WeekToggle
              weeks={weeks}
              selected={week}
              hrefFor={(n) => deskWeekPath(desk, n, fallbackWeek, Boolean(getSeasonWeek(year, n)), year)}
              seasonHref={`${deskHref(deskSlug, undefined, year)}?view=season`}
              seasonSelected={seasonView}
              seasonLabel="Total season"
            />
            <WeekBoard players={players} boxes={boxes} deskSlug={deskSlug} blankMissing />
            <p className="coverage-note">
              This desk tracks {counts.total} {desk.name} alumni on {year} NFL rosters.
            </p>
            <p className="footnote">
              PPR is offensive scoring only. Defense and OL show the stored box, not a fantasy total. Missing
              older-season fields stay blank.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}