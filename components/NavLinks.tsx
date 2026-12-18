"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { deskHref } from "@/lib/desks";
import { activeDeskNav, DESK_NAV, deskNavYear } from "@/lib/nav";
import type { Desk, DeskSlug } from "@/lib/types";
import { NavDrop } from "./NavDrop";

type Props = {
  desk?: Desk;
};

export function NavLinks({ desk }: Props) {
  const pathname = usePathname() || "/";
  const slug = desk?.slug as DeskSlug | undefined;
  const deskActive = slug ? activeDeskNav(pathname, slug) : null;
  const year = slug ? deskNavYear(pathname, slug) : undefined;
  const seasonal = (key: string) => key === "home" || key === "roster" || key === "stats";
  const [menuOpen, setMenuOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(pathname);
  const drawerId = useId();
  const open = menuOpen && openedOn === pathname;

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = desk && slug
    ? DESK_NAV.map((link) => {
        const href = deskHref(slug, link.page, seasonal(link.key) ? year : undefined);
        return (
          <Link key={link.key} href={href} className={deskActive === link.key ? "active" : undefined}>
            {link.label}
          </Link>
        );
      })
    : null;

  return (
    <nav className="nav-bar" aria-label="Primary">
      {desk && slug ? (
        <button
          type="button"
          className="nav-menu-btn"
          aria-expanded={open}
          aria-controls={drawerId}
          onClick={() => {
            setOpenedOn(pathname);
            setMenuOpen((value) => !(value && openedOn === pathname));
          }}
        >
          Menu
        </button>
      ) : null}
      <div className="nav-links nav-links-desktop">{links}</div>
      <div className="nav-drop-host" onClick={() => setMenuOpen(false)}>
        <NavDrop />
      </div>
      {desk && slug && open ? (
        <div className="nav-drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <div
            className="nav-drawer"
            id={drawerId}
            role="dialog"
            aria-label="Desk pages"
            onClick={(event) => event.stopPropagation()}
          >
            {links}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
