import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeskHero } from "@/components/DeskHero";
import { JsonLd } from "@/components/JsonLd";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatsUpdated } from "@/components/StatsUpdated";
import { WeekBoard } from "@/components/WeekBoard";
import { WeekToggle } from "@/components/WeekToggle";
import { deskWeekSummary, rankPerformers } from "@/lib/board";
import { deskHref, isDeskSlug, requireDesk, weekHref } from "@/lib/desks";
import {
  allSeasonWeekParams,
  getSeasonWeek,
  latestSeasonWeek,
  parseSeasonYear,
  playersForSchoolSeason,
  seasonBoxes,
  seasonWeekNumbers,
} from "@/lib/history";
import { newsArticleJsonLd } from "@/lib/news";
import { absUrl, deskBreadcrumb, deskWeekH1, deskWeekPath, deskWeekTitle, pageMetadata } from "@/lib/seo";
import { parseWeekParam } from "@/lib/weeks";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";

export const dynamic = "force-static";

export function generateStaticParams() {
  return allSeasonWeekParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; year: string; n: string }>;
}): Promise<Metadata> {
  const { desk: slug, year: raw, n } = await params;
  const year = parseSeasonYear(raw);
  const week = Number(n);
  if (!isDeskSlug(slug) || year == null || !getSeasonWeek(year, week)) return {};
  const desk = requireDesk(slug);
  return pageMetadata(
    deskWeekTitle(desk, week, year),
    `Week ${week} ${year} boxes for ${desk.name} alumni in the NFL.`,
    weekHref(desk.slug as DeskSlug, week, year),
  );
}

export default async function PastWeekRecapPage({
  params,
}: {
  params: Promise<{ desk: string; year: string; n: string }>;
}) {
  const { desk: slug, year: raw, n } = await params;
  if (!isDeskSlug(slug)) notFound();
  const year = parseSeasonYear(raw);
  if (year == null) notFound();
  if (year === SEASON_YEAR) redirect(weekHref(slug, Number(n)));
  const week = Number(n);
  const stamped = getSeasonWeek(year, week);
  if (!stamped) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const weeks = seasonWeekNumbers(year);
  const fallback = latestSeasonWeek(year);
  const selected = parseWeekParam(String(week), fallback, weeks);
  const boxes = seasonBoxes(year, selected);
  const players = playersForSchoolSeason(desk.id, year);
  const performers = rankPerformers(players, boxes);
  const summary = deskWeekSummary(desk.name, selected, players, boxes);

  return (
    <>
      <JsonLd
        data={deskBreadcrumb(desk, { name: `Week ${selected}`, path: weekHref(deskSlug, selected, year) }, year)}
      />
      <JsonLd
        data={newsArticleJsonLd(
          {
            id: `recap-${desk.id}-${year}-${selected}`,
            tag: `${year} Week ${selected}`,
            title: deskWeekH1(desk, selected, year),
            dek: summary,
            time: stamped.lastUpdated || `${year} Week ${selected}`,
            published: stamped.lastUpdated || undefined,
            author: "The Alums",
            playerIds: performers.slice(0, 8).map((p) => p.id),
            school: desk.id,
            week: selected,
            kind: "recap",
          },
          desk,
          absUrl(weekHref(deskSlug, selected, year)),
        )}
      />
      <main>
        <DeskHero
          desk={desk}
          h1={deskWeekH1(desk, selected, year)}
          homeHref={deskHref(deskSlug, undefined, year)}
        />
        <section className="section">
          <div className="wrap">
            <SeasonPicker deskSlug={deskSlug} year={year} />
            <p className="lede-summary">{summary}</p>
            <StatsUpdated iso={stamped.lastUpdated} />
            <WeekToggle
              weeks={weeks}
              selected={selected}
              hrefFor={(num) => deskWeekPath(desk, num, fallback, Boolean(getSeasonWeek(year, num)), year)}
            />
            <div style={{ marginTop: 18 }}>
              <WeekBoard players={players} boxes={boxes} deskSlug={deskSlug} blankMissing />
            </div>
            <p className="footnote">
              PPR is skill-position scoring only. A bye is never a game. Missing older-season fields stay blank.
            </p>
            <p style={{ marginTop: 24 }}>
              <Link className="more" href={deskHref(deskSlug, "stats", year)}>
                Full stats →
              </Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
