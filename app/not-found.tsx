import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="page network">
      <Header variant="network" />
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
      <Footer />
    </div>
  );
}
