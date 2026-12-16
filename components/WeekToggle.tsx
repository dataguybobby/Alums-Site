import Link from "next/link";

type Props = {
  weeks: number[];
  selected: number;
  hrefFor: (week: number) => string;
};

export function WeekToggle({ weeks, selected, hrefFor }: Props) {
  return (
    <div className="filters" id="week-toggle" role="group" aria-label="Select week">
      {weeks.map((n) => (
        <Link
          key={n}
          href={hrefFor(n)}
          scroll={false}
          className={`filter${n === selected ? " active" : ""}`}
          aria-current={n === selected ? "true" : undefined}
        >
          Week {n}
        </Link>
      ))}
    </div>
  );
}
