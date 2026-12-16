import Link from "next/link";
import { notFound } from "next/navigation";
import { DeskHero } from "@/components/DeskHero";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { StatsUpdated } from "@/components/StatsUpdated";
import { WeekToggle } from "@/components/WeekToggle";
import { deskWeekSummary, rankPerformers } from "@/lib/board";
import { deskHref, isDeskSlug, playerHref, requireDesk, weekHref } from "@/lib/desks";
import { pprCell, statLine } from "@/lib/format";
import { playersForSchool } from "@/lib/players";
import { newsArticleJsonLd } from "@/lib/news";
import { absUrl, deskBreadcrumb, deskWeekH1, deskWeekPath, deskWeekTitle, pageMetadata } from "@/lib/seo";
import { DESK_SLUGS, type DeskSlug } from "@/lib/types";
import {
  availableWeeks,
  boxesForWeek,
  getStaticWeek,
  parseWeekParam,
  resolveDefaultWeek,
  staticWeekNumbers,
} from "@/lib/weeks";
import type { Metadata } from "next";

export const revalidate = 3600;

export function generateStaticParams() {
  const weeks = staticWeekNumbers();
  return DESK_SLUGS.flatMap((desk) => weeks.map((n) => ({ desk, n: String(n) })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; n: string }>;
}): Promise<Metadata> {
  const { desk: slug, n } = await params;
  if (!isDeskSlug(slug)) return {};
  const week = Number(n);
  if (!getStaticWeek(week)) return {};
  const desk = requireDesk(slug);
  return pageMetadata(
    deskWeekTitle(desk, week),
    `Week ${week} boxes for ${desk.name} alumni in the NFL.`,
    weekHref(desk.slug as DeskSlug, week),
  );
}

export default async function WeekRecapPage({ params }: { params: Promise<{ desk: string; n: string }> }) {
  const { desk: slug, n } = await params;
  if (!isDeskSlug(slug)) notFound();
  const week = Number(n);
  const stamped = getStaticWeek(week);
  if (!stamped) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const weeks = await availableWeeks();
  const fallback = await resolveDefaultWeek();
  const selected = parseWeekParam(String(week), fallback.week, weeks);
  const { boxes, lastUpdated } = await boxesForWeek(selected);
  const players = playersForSchool(desk.id);
  const performers = rankPerformers(players, boxes);
  const summary = deskWeekSummary(desk.name, selected, players, boxes);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="home" />
      <JsonLd data={deskBreadcrumb(desk, { name: `Week ${selected}`, path: weekHref(deskSlug, selected) })} />
      <JsonLd
        data={newsArticleJsonLd(
          {
            id: `recap-${desk.id}-${selected}`,
            tag: `Week ${selected}`,
            title: deskWeekH1(desk, selected),
            dek: summary,
            time: lastUpdated || `Week ${selected}`,
            published: lastUpdated || undefined,
            author: "The Alums",
            playerIds: performers.slice(0, 8).map((p) => p.id),
            school: desk.id,
            week: selected,
            kind: "recap",
          },
          desk,
          absUrl(weekHref(deskSlug, selected)),
        )}
      />
      <main>
        <DeskHero desk={desk} h1={deskWeekH1(desk, selected)} />
        <section className="section">
          <div className="wrap">
            <p className="lede-summary">{summary}</p>
            <StatsUpdated iso={lastUpdated} />
            <WeekToggle
              weeks={weeks}
              selected={selected}
              hrefFor={(num) => deskWeekPath(desk, num, fallback.week, Boolean(getStaticWeek(num)))}
            />
            <div className="table-wrap" style={{ marginTop: 18 }}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Player</th>
                    <th scope="col">Pos</th>
                    <th scope="col">Pro team</th>
                    <th scope="col">Result</th>
                    <th scope="col">Line</th>
                    <th scope="col">PPR</th>
                  </tr>
                </thead>
                <tbody>
                  {performers.map((p, i) => (
                    <tr key={p.id}>
                      <th scope="row">{i + 1}</th>
                      <td>
                        <Link href={playerHref(deskSlug, p.id)}>{p.name}</Link>
                      </td>
                      <td>{p.pos}</td>
                      <td>{p.team}</td>
                      <td>{boxes[p.id]?.result || "—"}</td>
                      <td>{statLine(p, boxes[p.id])}</td>
                      <td>{pprCell(p, boxes[p.id])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="footnote">
              PPR is skill-position scoring only. Defense and OL show the stored box, not a fantasy total.
            </p>
            <p style={{ marginTop: 24 }}>
              <Link className="more" href={deskHref(deskSlug, "stats")}>
                Full stats →
              </Link>
            </p>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
