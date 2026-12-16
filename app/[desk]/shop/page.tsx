import { notFound } from "next/navigation";
import Link from "next/link";
import { DeskHero } from "@/components/DeskHero";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
import { deskShopH1, deskShopTitle, pageMetadata } from "@/lib/seo";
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
    deskShopTitle(desk),
    `Affiliate gear for the ${desk.name} tree is coming soon.`,
    deskHref(desk.slug as DeskSlug, "shop"),
    { robots: { index: false, follow: false } },
  );
}

export default async function ShopPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="shop" />
      <main>
        <DeskHero desk={desk} h1={deskShopH1(desk)} />
        <section className="section">
          <div className="wrap">
            <h2>Shop — coming soon</h2>
            <p className="lede" style={{ maxWidth: "46ch", marginTop: 12 }}>
              Affiliate gear for this tree is next. The Sunday board is live now.
            </p>
            <p style={{ marginTop: 18 }}>
              <Link className="more" href={desk.href}>
                Back to the desk →
              </Link>
            </p>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
