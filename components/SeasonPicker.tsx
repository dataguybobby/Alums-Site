import Link from "next/link";
import { deskHref } from "@/lib/desks";
import { ALL_YEARS } from "@/lib/history";
import type { DeskSlug } from "@/lib/types";

type DeskPage = "roster" | "stats" | undefined;

type Props = {
  deskSlug: DeskSlug;
  year: number;
  page?: DeskPage;
};

export function SeasonPicker({ deskSlug, year, page }: Props) {
  const years = ALL_YEARS.slice().reverse();
  return (
    <nav className="filters week-filters" aria-label="Season">
      {years.map((item) => (
        <Link
          key={item}
          href={deskHref(deskSlug, page, item)}
          className={`filter${item === year ? " active" : ""}`}
          aria-current={item === year ? "true" : undefined}
        >
          {item}
        </Link>
      ))}
    </nav>
  );
}
