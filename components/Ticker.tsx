"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { playerHref } from "@/lib/desks";
import type { TickerItem } from "@/lib/format";
import { tickerDurationSeconds } from "@/lib/ticker-speed";

type Props = {
  items: TickerItem[];
};

function TickerName({ item, duplicate }: { item: TickerItem; duplicate?: boolean }) {
  if (!item.playerId || !item.desk) return item.name;
  return (
    <Link
      href={playerHref(item.desk, item.playerId)}
      tabIndex={duplicate ? -1 : undefined}
      onFocus={(event) => event.currentTarget.scrollIntoView({ inline: "center", block: "nearest" })}
    >
      {item.name}
    </Link>
  );
}

function TickerCopy({ items, duplicate }: { items: TickerItem[]; duplicate?: boolean }) {
  return items.map((item, i) => (
    <span
      className="ticker-item"
      key={`${duplicate ? "dup" : "src"}-${item.playerId || item.name}-${i}`}
      aria-hidden={duplicate || undefined}
    >
      <TickerName item={item} duplicate={duplicate} />
      {item.rest}
    </span>
  ));
}

export function Ticker({ items }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState<number | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || !items.length) return;
    const node: HTMLDivElement = el;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    function apply() {
      if (reduced.matches) {
        setDuration(null);
        return;
      }
      const copyWidth = node.scrollWidth / 2;
      const next = tickerDurationSeconds(copyWidth);
      setDuration(next > 0 ? next : null);
    }

    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(node);
    reduced.addEventListener("change", apply);
    void document.fonts?.ready.then(apply);
    return () => {
      ro.disconnect();
      reduced.removeEventListener("change", apply);
    };
  }, [items]);

  if (!items.length) return <div className="ticker" aria-hidden="true" />;

  const style =
    duration != null
      ? ({
          "--ticker-duration": `${duration}s`,
          "--ticker-play": "running",
        } as CSSProperties)
      : undefined;

  return (
    <div className="ticker" aria-label="Week ticker">
      <div className="ticker-track" ref={trackRef} style={style} data-ticker-duration={duration ?? undefined}>
        <TickerCopy items={items} />
        <TickerCopy items={items} duplicate />
      </div>
    </div>
  );
}
