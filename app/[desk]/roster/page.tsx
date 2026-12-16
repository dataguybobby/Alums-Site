import { notFound } from "next/navigation";
import { DeskHero } from "@/components/DeskHero";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { RosterBrowser } from "@/components/RosterBrowser";
import { Ticker } from "@/components/Ticker";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { tickerItem } from "@/lib/format";
import { playersForSchool } from "@/lib/players";
import { deskBreadcrumb, deskRosterH1, deskRosterTitle, pageMetadata } from "@/lib/seo";
import { boxesForWeek, resolveDefaultWeek } from "@/lib/weeks";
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
    deskRosterTitle(desk),
    `${desk.name} alumni on NFL rosters.`,
    deskHref(desk.slug as DeskSlug, "roster"),
  );
}

export default async function RosterPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const fallback = await resolveDefaultWeek();
  const { boxes } = await boxesForWeek(fallback.week);
  const players = playersForSchool(desk.id);
  const ticker = players.filter((p) => p.featured || boxes[p.id]).map((p) => tickerItem(p, boxes[p.id]));
  const nflCount = players.filter((p) => (p.league || "NFL") !== "CFL").length;

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="roster" />
      <JsonLd data={deskBreadcrumb(desk, { name: "Players", path: deskHref(deskSlug, "roster") })} />
      <Ticker items={ticker} />
      <main>
        <DeskHero desk={desk} h1={deskRosterH1(desk)} />
        <section className="section">
          <div className="wrap">
            <p className="coverage-note">
              This desk currently tracks {nflCount} {desk.name} alumni on NFL rosters.
            </p>
            <RosterBrowser
              players={players}
              boxes={boxes}
              week={fallback.week}
              deskSlug={deskSlug}
              emptyLabel={`No ${desk.name} alumni match that filter.`}
            />
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
