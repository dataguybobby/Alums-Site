import { notFound } from "next/navigation";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Seal } from "@/components/Seal";
import { StatsBoards } from "@/components/StatsBoards";
import { Ticker } from "@/components/Ticker";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { tickerItem } from "@/lib/format";
import { playersForSchool } from "@/lib/players";
import { availableWeeks, boxesForWeek, parseWeekParam, resolveDefaultWeek } from "@/lib/weeks";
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
  return {
    title: `Stats · ${desk.channel}`,
    description: `Week-by-week box scores for ${desk.name} alumni.`,
    alternates: { canonical: deskHref(desk.slug as DeskSlug, "stats") },
  };
}

export default async function StatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ desk: string }>;
  searchParams: Promise<{ week?: string }>;
}) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const query = await searchParams;
  const weeks = await availableWeeks();
  const fallback = await resolveDefaultWeek();
  const selectedWeek = parseWeekParam(query.week, fallback.week, weeks);
  const players = playersForSchool(desk.id);
  const { boxes } = await boxesForWeek(selectedWeek);
  const ticker = players
    .filter((p) => p.featured || boxes[p.id])
    .map((p) => tickerItem(p, boxes[p.id]));

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="stats" />
      <Ticker items={ticker} />
      <main>
        <section className="hero slim">
          <div className="wrap hero-title">
            <Link href={desk.href}>
              <Seal src={desk.seal} alt={desk.channel} size={72} className="hero-seal" />
            </Link>
            <h1>
              <Link href={desk.href}>{desk.channel}</Link>
            </h1>
          </div>
        </section>
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Stats</h2>
                <p>Pick a week, then a position. PPR sits on every line. Next-week projection is the last column.</p>
              </div>
            </div>
            <StatsBoards
              players={players}
              boxes={boxes}
              weeks={weeks}
              selectedWeek={selectedWeek}
              deskSlug={deskSlug}
            />
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
