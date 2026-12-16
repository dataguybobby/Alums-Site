import { notFound } from "next/navigation";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PlayerCard } from "@/components/PlayerCard";
import { Seal } from "@/components/Seal";
import { deskHref, isDeskSlug, playerHref, requireDesk } from "@/lib/desks";
import { allProspects, playersForSchool } from "@/lib/players";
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
  return {
    title: `Draft · ${desk.channel}`,
    description: `Watch list and recent draftees for ${desk.name}.`,
    alternates: { canonical: deskHref(desk.slug as DeskSlug, "draft") },
  };
}

export default async function DraftPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const fallback = await resolveDefaultWeek();
  const { boxes } = await boxesForWeek(fallback.week);
  const rookies = playersForSchool(desk.id).filter((p) => String(p.draft).includes("2026"));
  const showProspects = desk.id === "oregon";

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="draft" />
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
        {showProspects ? (
          <section className="section">
            <div className="wrap">
              <div className="section-head">
                <div>
                  <h2>2027 watch list</h2>
                  <p>Declared and likely Ducks. Cells marked TBA until official combine / pro day sheets.</p>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Player</th>
                      <th scope="col">Pos</th>
                      <th scope="col">Class</th>
                      <th scope="col">Ht</th>
                      <th scope="col">Wt</th>
                      <th scope="col">40</th>
                      <th scope="col">Vert</th>
                      <th scope="col">Broad</th>
                      <th scope="col">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allProspects.map((d) => (
                      <tr key={d.id}>
                        <td>{d.name}</td>
                        <td>{d.pos}</td>
                        <td>{d.class}</td>
                        <td>{d.ht}</td>
                        <td>{d.wt}</td>
                        <td>{d.forty}</td>
                        <td>{d.vert}</td>
                        <td>{d.broad}</td>
                        <td>{d.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : (
          <section className="section">
            <div className="wrap">
              <h2>Draft board</h2>
              <p className="lede" style={{ marginTop: 12 }}>
                Heights, weights, and workout marks land when the next {desk.name} class is measured.
              </p>
            </div>
          </section>
        )}
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>2026 class already in the league</h2>
                <p>Last April&apos;s alumni who made a 53.</p>
              </div>
              <Link className="more" href={deskHref(deskSlug, "roster")}>
                Players →
              </Link>
            </div>
            <div className="grid-3">
              {rookies.length ? (
                rookies.map((p) => (
                  <PlayerCard
                    key={p.id}
                    player={p}
                    href={playerHref(deskSlug, p.id)}
                    week={fallback.week}
                    box={boxes[p.id] || {}}
                  />
                ))
              ) : (
                <p className="empty">No 2026 draftees tagged on this desk yet.</p>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
