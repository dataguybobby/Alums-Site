import { notFound, redirect } from "next/navigation";
import { DeskHero } from "@/components/DeskHero";
import { JsonLd } from "@/components/JsonLd";
import { RosterBrowser } from "@/components/RosterBrowser";
import { SeasonPicker } from "@/components/SeasonPicker";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import {
  allSeasonParams,
  deskSeasonCounts,
  latestSeasonWeek,
  parseSeasonYear,
  playersForSchoolSeason,
  seasonBoxes,
} from "@/lib/history";
import { deskBreadcrumb, deskRosterH1, deskRosterTitle, pageMetadata } from "@/lib/seo";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";

export const dynamic = "force-static";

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
    deskRosterTitle(desk, year),
    `${desk.name} alumni on ${year} NFL rosters.`,
    deskHref(desk.slug as DeskSlug, "roster", year),
  );
}

export default async function PastRosterPage({
  params,
}: {
  params: Promise<{ desk: string; year: string }>;
}) {
  const { desk: slug, year: raw } = await params;
  if (!isDeskSlug(slug)) notFound();
  const year = parseSeasonYear(raw);
  if (year == null) notFound();
  if (year === SEASON_YEAR) redirect(deskHref(slug, "roster"));
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const week = latestSeasonWeek(year);
  const boxes = seasonBoxes(year, week);
  const players = playersForSchoolSeason(desk.id, year);
  const counts = deskSeasonCounts(players);

  return (
    <>
      <JsonLd
        data={deskBreadcrumb(desk, { name: "Players", path: deskHref(deskSlug, "roster", year) }, year)}
      />
      <main>
        <DeskHero desk={desk} h1={deskRosterH1(desk, year)} homeHref={deskHref(deskSlug, undefined, year)} />
        <section className="section">
          <div className="wrap">
            <SeasonPicker deskSlug={deskSlug} year={year} page="roster" />
            <p className="coverage-note">
              This desk tracks {counts.total} {desk.name} alumni on {year} NFL rosters.
            </p>
            <RosterBrowser
              players={players}
              boxes={boxes}
              week={week}
              deskSlug={deskSlug}
              emptyLabel={`No ${desk.name} alumni match that filter.`}
            />
          </div>
        </section>
      </main>
    </>
  );
}
