"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { desks } from "@/lib/desks";

export function NavDrop() {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, right: 0 });
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  function place() {
    const box = button.current?.getBoundingClientRect();
    if (!box) return;
    setCoords({ top: box.bottom + 6, right: Math.max(8, window.innerWidth - box.right) });
  }

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    function onClick(e: MouseEvent) {
      const node = e.target as Node;
      if (root.current?.contains(node) || menu.current?.contains(node)) return;
      setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  return (
    <div className={`nav-drop${open ? " open" : ""}`} ref={root}>
      <button
        type="button"
        className="nav-drop-btn"
        ref={button}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onFocus={(event) => event.currentTarget.scrollIntoView({ inline: "nearest", block: "nearest" })}
        onClick={() => {
          const box = button.current?.getBoundingClientRect();
          if (box) setCoords({ top: box.bottom + 6, right: Math.max(8, window.innerWidth - box.right) });
          setOpen((v) => !v);
        }}
      >
        Teams
      </button>
      {open ? (
        <div
          className="nav-drop-menu"
          id={menuId}
          role="menu"
          ref={menu}
          style={{ display: "block", top: coords.top, right: coords.right }}
        >
          {desks.map((d) => (
            <Link key={d.slug} href={d.href} role="menuitem" onClick={() => setOpen(false)}>
              {d.channel} - {d.name}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
