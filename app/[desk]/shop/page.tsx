import { notFound } from "next/navigation";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Seal } from "@/components/Seal";
import { deskHref, isDeskSlug, requireDesk } from "@/lib/desks";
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
    title: `Shop · ${desk.channel}`,
    description: `Affiliate gear for the ${desk.name} tree is coming soon.`,
    alternates: { canonical: deskHref(desk.slug as DeskSlug, "shop") },
  };
}

export default async function ShopPage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="shop" />
      <main>
        <section className="hero slim">
          <div className="wrap hero-title">
            <Link href={desk.href}>
              <Seal src={desk.seal} alt={desk.channel} size={72} className="hero-seal" />
            </Link>
            <h1>{desk.channel}</h1>
          </div>
        </section>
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
