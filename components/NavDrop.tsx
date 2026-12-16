"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { desks } from "@/lib/desks";

export function NavDrop() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <div className={`nav-drop${open ? " open" : ""}`} ref={root}>
      <button
        type="button"
        className="nav-drop-btn"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        Teams
      </button>
      <div className="nav-drop-menu" id={menuId} role="menu">
        {desks.map((d) => (
          <Link key={d.slug} href={d.href} role="menuitem" onClick={() => setOpen(false)}>
            {d.channel} - {d.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
