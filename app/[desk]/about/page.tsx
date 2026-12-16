import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import type { Metadata } from "next";

export const revalidate = 3600;

export function generateStaticParams() {
  return [{ desk: "producks" }];
}

export const metadata: Metadata = {
  title: "The Idea",
  description: "Product brief for The Alums.",
  alternates: { canonical: "/producks/about/" },
};

export default async function AboutPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  if (!desk.hasAbout) notFound();

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="about" />
      <main>
        <section className="section">
          <div className="wrap prose">
            <div className="kicker">Product brief</div>
            <h1 style={{ fontSize: 56, textTransform: "uppercase", lineHeight: 0.95 }}>A desk for a college tree.</h1>
            <p style={{ fontSize: 18, marginTop: 16 }}>
              Bleacher Report organizes the sports internet around leagues and teams. The Alums organizes it around{" "}
              <em>where they went to school</em>. Oregon is the beachhead because the pipeline is deep, the brand is
              loud, and former Ducks fill NFL 53-man rosters every Sunday.
            </p>
            <h2>What v1 has to do</h2>
            <ul>
              <li>
                <b>Roster truth.</b> Every alum on a 53, plus IR / practice squad flags.
              </li>
              <li>
                <b>Sunday board.</b> One page with every box score after the slate.
              </li>
              <li>
                <b>News filter.</b> Keep only stories that mention a rostered alum.
              </li>
              <li>
                <b>Fantasy layer.</b> PPR actuals + weekly projection + a start/sit chip.
              </li>
              <li>
                <b>Player files.</b> College years, draft slot, current team, season line.
              </li>
            </ul>
            <h2>Name and brand</h2>
            <p>
              Network name is <b>The Alums</b>. Oregon lives at <code>/producks</code> as a channel, not the company.
              Footer: not affiliated with UO, the NFL, the CFL, or Alum hotels. Sibling desks share the same engine.
            </p>
            <h2>Legal</h2>
            <p>
              Player names and stats are facts. Do not use official NFL or university marks without a license. Do not
              republish full articles.
            </p>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
