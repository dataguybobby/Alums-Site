import Link from "next/link";

type Props = {
  weeks: number[];
  selected: number;
  hrefFor: (week: number) => string;
  seasonHref?: string;
  seasonSelected?: boolean;
  seasonLabel?: string;
};

export function WeekToggle({
  weeks,
  selected,
  hrefFor,
  seasonHref,
  seasonSelected = false,
  seasonLabel = "Season so far",
}: Props) {
  return (
    <div className="filters" id="week-toggle" role="group" aria-label="Select week or season">
      {seasonHref ? (
        <Link
          href={seasonHref}
          scroll={false}
          className={`filter${seasonSelected ? " active" : ""}`}
          aria-current={seasonSelected ? "true" : undefined}
        >
          {seasonLabel}
        </Link>
      ) : null}
      {weeks.map((n) => (
        <Link
          key={n}
          href={hrefFor(n)}
          scroll={false}
          className={`filter${!seasonSelected && n === selected ? " active" : ""}`}
          aria-current={!seasonSelected && n === selected ? "true" : undefined}
        >
          Week {n}
        </Link>
      ))}
    </div>
  );
}
