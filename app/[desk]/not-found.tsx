import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Page not found" },
  description: "That URL is not on this desk.",
  robots: { index: false, follow: false, nocache: true },
};

export default function DeskNotFound() {
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <h1>Page not found</h1>
          <p className="lede" style={{ marginTop: 16 }}>
            That URL is not on this desk. Head back to the board or the network home.
          </p>
          <p style={{ marginTop: 22 }}>
            <Link className="more" href="/">
              The Alums home →
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
