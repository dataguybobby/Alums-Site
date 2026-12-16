import Link from "next/link";
import { playerHref } from "@/lib/desks";
import type { TickerItem } from "@/lib/format";

type Props = {
  items: TickerItem[];
};

function TickerName({ item, duplicate }: { item: TickerItem; duplicate?: boolean }) {
  if (!item.playerId || !item.desk) return item.name;
  return (
    <Link href={playerHref(item.desk, item.playerId)} tabIndex={duplicate ? -1 : undefined}>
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
  if (!items.length) return <div className="ticker" aria-hidden="true" />;
  return (
    <div className="ticker" aria-label="Week ticker">
      <div className="ticker-track">
        <TickerCopy items={items} />
        <TickerCopy items={items} duplicate />
      </div>
    </div>
  );
}
