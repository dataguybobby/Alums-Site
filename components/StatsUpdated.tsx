import { formatUpdated } from "@/lib/seo";

export function StatsUpdated({ iso }: { iso: string | null | undefined }) {
  const label = formatUpdated(iso);
  if (!label) return null;
  return <p className="updated">Stats updated {label}</p>;
}
