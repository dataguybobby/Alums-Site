import { notFound } from "next/navigation";
import Link from "next/link";
import { DeskHero } from "@/components/DeskHero";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { newsArticleHref, newsForDesk } from "@/lib/news";
import { getPlayer } from "@/lib/players";
import { deskBreadcrumb, deskNewsH1, deskNewsTitle, pageMetadata } from "@/lib/seo";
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
    deskNewsTitle(desk),
    `Stories and week recaps for ${desk.name} alumni in the NFL.`,
    deskHref(desk.slug as DeskSlug, "news"),
  );
}

export default async function NewsPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const news = newsForDesk(desk.id);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="news" />
      <JsonLd data={deskBreadcrumb(desk, { name: "News", path: deskHref(deskSlug, "news") })} />
      <main>
        <DeskHero desk={desk} h1={deskNewsH1(desk)} />
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Newsroom</h2>
                <p>Week recaps from the stored boxes, plus desk stories checked against those boxes.</p>
              </div>
            </div>
            {news.length ? (
              news.map((n) => {
                const names = n.playerIds.map((id) => getPlayer(id)?.name).filter(Boolean);
                const href = newsArticleHref(deskSlug, n);
                return (
                  <article className="card pad" id={n.id} key={n.id} style={{ marginBottom: 16 }}>
                    <span className="tag">{n.tag}</span>
                    <h3 style={{ fontSize: 28, margin: "8px 0" }}>
                      <Link href={href}>{n.title}</Link>
                    </h3>
                    <p style={{ color: "#c5d1ca" }}>{n.dek}</p>
                    <p style={{ marginTop: 12, fontSize: 12, color: "#8a9a91" }}>
                      {n.time} · {n.author}
                      {names.length ? ` · ${names.join(", ")}` : ""}
                    </p>
                  </article>
                );
              })
            ) : (
              <p className="empty">No stories or week recaps for {desk.name} yet.</p>
            )}
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
