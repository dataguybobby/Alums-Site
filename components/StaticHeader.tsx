import Link from "next/link";
import { desks } from "@/lib/desks";
import { Seal } from "./Seal";

/** Server-only header so the 404 HTML can render without client nav. */
export function StaticHeader() {
  return (
    <header className="nav">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="wrap nav-inner">
        <Link className="brand" href="/" aria-label="The Alums home">
          <span className="seal-wrap">
            <Seal src="/alums-seal-cream.webp" alt="" size={44} priority />
          </span>
          THE&nbsp;ALUMS
        </Link>
        <nav className="nav-bar" aria-label="Primary">
          <div className="nav-links">
            <Link href="/" className="active">
              Network
            </Link>
          </div>
          <details className="nav-drop">
            <summary className="nav-drop-btn">Teams</summary>
            <div className="nav-drop-menu" style={{ display: "block", position: "absolute", top: "100%", right: 0 }}>
              {desks.map((d) => (
                <Link key={d.slug} href={d.href}>
                  {d.channel} - {d.name}
                </Link>
              ))}
            </div>
          </details>
        </nav>
      </div>
    </header>
  );
}
