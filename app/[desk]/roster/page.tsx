import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RosterBrowser } from "@/components/RosterBrowser";
import { Seal } from "@/components/Seal";
import { Ticker } from "@/components/Ticker";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { tickerItem } from "@/lib/format";
import { playersForSchool } from "@/lib/players";
import { boxesForWeek, resolveDefaultWeek } from "@/lib/weeks";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";
import Link from "next/link";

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
    title: `Players · ${desk.channel}`,
    description: `${desk.name} alumni on NFL rosters.`,
    alternates: { canonical: deskHref(desk.slug as DeskSlug, "roster") },
  };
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

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="roster" />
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
