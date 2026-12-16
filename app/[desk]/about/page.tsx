import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { deskAboutTitle, deskBreadcrumb, pageMetadata } from "@/lib/seo";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { SEASON_YEAR, SITE_NAME } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";

export const revalidate = 3600;

export function generateStaticParams() {
  return [{ desk: "producks" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string }>;
}): Promise<Metadata> {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) return {};
  const desk = requireDesk(slug);
  return pageMetadata(
    deskAboutTitle(desk),
    `${SITE_NAME} tracks ${desk.name} alumni in the NFL — week boards, player files, and PPR from nflverse and ESPN.`,
    deskHref(desk.slug as DeskSlug, "about"),
  );
}

export default async function AboutPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  if (!desk.hasAbout) notFound();

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="about" />
      <JsonLd data={deskBreadcrumb(desk, { name: "About", path: deskHref(desk.slug as DeskSlug, "about") })} />
      <main>
        <section className="section">
          <div className="wrap prose">
            <div className="kicker">{desk.channel}</div>
            <h1 style={{ fontSize: 56, textTransform: "uppercase", lineHeight: 0.95 }}>About The Alums</h1>
            <p style={{ fontSize: 18, marginTop: 16 }}>
              The Alums is a week scoreboard for college trees in the NFL. Each desk follows one school&apos;s alumni
              — currently Oregon, Alabama, Ohio State, Georgia, and Penn State — and posts the Sunday boxes in one
              place.
            </p>
            <h2>What it tracks</h2>
            <p>
              Rostered alumni, week results, passing/rushing/receiving/defense lines, and PPR built from those stored
              boxes. Player pages keep the college years, draft slot, current team, and season line when those fields
              are in the data.
            </p>
            <h2>Data sources</h2>
            <p>
              Completed weeks are snapshotted from{" "}
              <a href="https://github.com/nflverse/nflverse-data" rel="noreferrer">
                nflverse
              </a>
              . The live week uses ESPN&apos;s public site API. {SEASON_YEAR} snapshots run Tuesday and Friday. Past
              weeks are served from the committed files; ESPN is not used for them at request time.
            </p>
            <h2>Independence</h2>
            <p>
              The Alums is independent. It is not affiliated with any university, the NFL, or the CFL. Player names and
              stats are facts. Official marks stay with their owners.
            </p>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
