import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { deskHref, isDeskSlug, playerHref, requireDesk } from "@/lib/desks";
import { editorialNews, newsArticleHref, newsArticleJsonLd, newsBySlug } from "@/lib/news";
import { getPlayer } from "@/lib/players";
import { absUrl, deskBreadcrumb, pageMetadata } from "@/lib/seo";
import { DESK_SLUGS, type DeskSlug } from "@/lib/types";
import type { Metadata } from "next";

export const revalidate = 3600;

export function generateStaticParams() {
  return DESK_SLUGS.flatMap((desk) =>
    editorialNews()
      .filter((item) => {
        if (!item.slug) return false;
        const deskRec = requireDesk(desk);
        return item.school === deskRec.id;
      })
      .map((item) => ({ desk, slug: item.slug as string })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; slug: string }>;
}): Promise<Metadata> {
  const { desk: deskSlug, slug } = await params;
  if (!isDeskSlug(deskSlug)) return {};
  const desk = requireDesk(deskSlug);
  const item = newsBySlug(slug);
  if (!item || item.school !== desk.id) return { title: "Story not found" };
  const url = newsArticleHref(desk.slug as DeskSlug, item);
  return pageMetadata(`${item.title} · ${desk.channel}`, item.dek, url);
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ desk: string; slug: string }>;
}) {
  const { desk: deskSlug, slug } = await params;
  if (!isDeskSlug(deskSlug)) notFound();
  const desk = requireDesk(deskSlug);
  const item = newsBySlug(slug);
  if (!item || item.school !== desk.id || !item.slug) notFound();
  const url = newsArticleHref(desk.slug as DeskSlug, item);
  const chips = item.playerIds.map((id) => getPlayer(id)).filter(Boolean);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="news" />
      <JsonLd data={deskBreadcrumb(desk, { name: item.title, path: url })} />
      <JsonLd data={newsArticleJsonLd(item, desk, absUrl(url))} />
      <main>
        <section className="section">
          <div className="wrap prose">
            <p className="kicker">{item.tag}</p>
            <h1>{item.title}</h1>
            <p className="lede" style={{ marginTop: 12 }}>
              {item.dek}
            </p>
            <p style={{ marginTop: 12, fontSize: 13, color: "#8a9a91" }}>
              {item.time} · {item.author || "The Alums"}
            </p>
            {chips.length ? (
              <p className="chips" style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {chips.map((p) =>
                  p ? (
                    <Link className="chip gold" key={p.id} href={playerHref(desk.slug as DeskSlug, p.id)}>
                      {p.name}
                    </Link>
                  ) : null,
                )}
              </p>
            ) : null}
            {(item.body || []).map((para) => (
              <p key={para.slice(0, 24)} style={{ marginTop: 16, maxWidth: "70ch" }}>
                {para}
              </p>
            ))}
            {item.sources?.length ? (
              <p style={{ marginTop: 24, fontSize: 14 }}>
                <b>Sources:</b>{" "}
                {item.sources.map((source, i) => (
                  <span key={source.url}>
                    {i ? " · " : ""}
                    <a href={source.url} target="_blank" rel="noopener noreferrer">
                      {source.label}
                    </a>
                  </span>
                ))}
              </p>
            ) : null}
            <p style={{ marginTop: 28 }}>
              <Link className="more" href={deskHref(desk.slug as DeskSlug, "news")}>
                All news →
              </Link>
            </p>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
