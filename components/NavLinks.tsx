"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { deskHref } from "@/lib/desks";
import { activeDeskNav, DESK_NAV, deskNavYear, isNetworkHome } from "@/lib/nav";
import type { Desk, DeskSlug } from "@/lib/types";
import { NavDrop } from "./NavDrop";

type Props = {
  desk?: Desk;
};

export function NavLinks({ desk }: Props) {
  const pathname = usePathname() || "/";
  const slug = desk?.slug as DeskSlug | undefined;
  const deskActive = slug ? activeDeskNav(pathname, slug) : null;
  const networkActive = isNetworkHome(pathname);
  const year = slug ? deskNavYear(pathname, slug) : undefined;
  const seasonal = (key: string) => key === "home" || key === "roster" || key === "stats";

  return (
    <nav className="nav-bar" aria-label="Primary">
      <div className="nav-links">
        {desk && slug ? (
          DESK_NAV.map((link) => {
            const href = deskHref(slug, link.page, seasonal(link.key) ? year : undefined);
            return (
              <Link key={link.key} href={href} className={deskActive === link.key ? "active" : undefined}>
                {link.label}
              </Link>
            );
          })
        ) : (
          <Link href="/" className={networkActive ? "active" : undefined}>
            Network
          </Link>
        )}
      </div>
      <NavDrop />
    </nav>
  );
}
