import Link from "next/link";
import { StaticNetworkChrome } from "@/components/SiteChrome";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: { absolute: "Page not found" },
  description: "That URL is not on the board.",
  robots: { index: false, follow: false, nocache: true },
};

export default function NotFound() {
  return (
    <StaticNetworkChrome>
      <main>
        <section className="hero">
          <div className="wrap">
            <h1>Page not found</h1>
            <p className="lede" style={{ marginTop: 16 }}>
              That URL is not on the board. Head back to the network home or a school desk.
            </p>
            <p style={{ marginTop: 22 }}>
              <Link className="more" href="/">
                The Alums home →
              </Link>
            </p>
          </div>
        </section>
      </main>
    </StaticNetworkChrome>
  );
}
