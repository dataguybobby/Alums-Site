import Link from "next/link";
import { deskHref, desks } from "@/lib/desks";
import type { Desk, DeskSlug } from "@/lib/types";
import { NavDrop } from "./NavDrop";
import { Seal } from "./Seal";

type Props = {
  variant: "network" | "desk";
  desk?: Desk;
  active?: string;
};

const DESK_LINKS: Array<{ href: string; label: string; key: string }> = [
  { href: "", label: "Home", key: "home" },
  { href: "roster", label: "Players", key: "roster" },
  { href: "stats", label: "Stats", key: "stats" },
  { href: "news", label: "News", key: "news" },
  { href: "draft", label: "Draft", key: "draft" },
  { href: "shop", label: "Shop", key: "shop" },
];

export function Header({ variant, desk, active }: Props) {
  return (
    <header className="nav">
      <div className="wrap nav-inner">
        <Link className="brand" href="/">
          <span className="seal-wrap">
            <Seal src="/alums-seal-cream.webp" alt="The Alums" size={44} priority />
          </span>
          THE&nbsp;ALUMS
        </Link>
        <nav className="nav-links" aria-label="Primary">
          {variant === "network" ? (
            <>
              <Link href="/" className={active === "network" ? "active" : undefined}>
                Network
              </Link>
              <NavDrop />
            </>
          ) : desk ? (
            <>
              {DESK_LINKS.map((link) => {
                const href = deskHref(desk.slug as DeskSlug, link.href || undefined);
                return (
                  <Link key={link.key} href={href} className={active === link.key ? "active" : undefined}>
                    {link.label}
                  </Link>
                );
              })}
              {desk.hasAbout ? (
                <Link
                  href={deskHref(desk.slug as DeskSlug, "about")}
                  className={active === "about" ? "active" : undefined}
                >
                  The Idea
                </Link>
              ) : null}
            </>
          ) : (
            desks.map((d) => (
              <Link key={d.slug} href={d.href}>
                {d.channel}
              </Link>
            ))
          )}
        </nav>
      </div>
    </header>
  );
}
