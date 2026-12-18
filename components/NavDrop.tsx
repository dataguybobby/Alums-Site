"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { desks } from "@/lib/desks";

export function NavDrop() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState({ top: 0, right: 8, left: null as number | null, maxHeight: 320 });
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const showSearch = desks.length > 5;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return desks;
    return desks.filter((d) => `${d.channel} ${d.name} ${d.university}`.toLowerCase().includes(needle));
  }, [query]);

  function place() {
    const box = button.current?.getBoundingClientRect();
    if (!box) return;
    const mobile = window.innerWidth <= 800;
    const top = box.bottom + 6;
    setCoords({
      top,
      right: mobile ? 8 : Math.max(8, window.innerWidth - box.right),
      left: mobile ? 8 : null,
      maxHeight: Math.max(160, window.innerHeight - top - 16),
    });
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
          place();
          setOpen((v) => !v);
          if (open) setQuery("");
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
          style={{
            display: "block",
            top: coords.top,
            right: coords.right,
            left: coords.left ?? undefined,
            maxHeight: coords.maxHeight,
          }}
        >
          {showSearch ? (
            <input
              className="nav-drop-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a school"
              aria-label="Find a school"
            />
          ) : null}
          {filtered.map((d) => (
            <Link key={d.slug} href={d.href} role="menuitem" onClick={() => setOpen(false)}>
              {d.channel} — {d.name}
            </Link>
          ))}
          {filtered.length === 0 ? <p className="nav-drop-empty">No matching school.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
