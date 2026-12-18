import { formatUpdated } from "@/lib/seo";

export function StatsUpdated({
  iso,
  caption = "Stats updated",
}: {
  iso: string | null | undefined;
  caption?: string;
}) {
  const label = formatUpdated(iso);
  if (!label) return null;
  return <p className="updated">{caption} {label}</p>;
}
