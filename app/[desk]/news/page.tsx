import { notFound } from "next/navigation";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Seal } from "@/components/Seal";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { newsHref } from "@/lib/format";
import { getPlayer, newsForSchool } from "@/lib/players";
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
    title: `News · ${desk.channel}`,
    description: `Stories that mention ${desk.name} alumni.`,
    alternates: { canonical: deskHref(desk.slug as DeskSlug, "news") },
  };
}

export default async function NewsPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const news = newsForSchool(desk.id);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="news" />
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
                <h2>Newsroom</h2>
                <p>
                  {desk.id === "oregon"
                    ? "Week 1 copy written in The Alums voice. In production this is a CMS plus a news API filtered to roster IDs."
                    : `Headlines that mention ${desk.name} alumni. The Sunday board is live now.`}
                </p>
              </div>
            </div>
            {news.length ? (
              news.map((n) => {
                const names = n.playerIds.map((id) => getPlayer(id)?.name).filter(Boolean);
                const href = newsHref(n);
                return (
                  <article className="card pad" id={n.id} key={n.id} style={{ marginBottom: 16 }}>
                    <span className="tag">{n.tag}</span>
                    <h3 style={{ fontSize: 28, margin: "8px 0" }}>
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {n.title}
                      </a>
                    </h3>
                    <p style={{ color: "#c5d1ca" }}>{n.dek}</p>
                    <p style={{ marginTop: 12, fontSize: 12, color: "#8a9a91" }}>
                      {n.time} · {n.source || n.author}
                      {names.length ? ` · ${names.join(", ")}` : ""} ·{" "}
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        Open article
                      </a>
                    </p>
                  </article>
                );
              })
            ) : (
              <p className="empty">School feed is next. The Sunday board is live now.</p>
            )}
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
