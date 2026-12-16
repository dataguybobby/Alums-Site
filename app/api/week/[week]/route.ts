import { NextResponse } from "next/server";
import { clampWeek } from "@/lib/espn";
import { boxesForWeek } from "@/lib/weeks";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ week: string }> }) {
  const { week: raw } = await params;
  const week = clampWeek(Number(raw));
  if (!week) {
    return NextResponse.json({ error: "week must be 1–18" }, { status: 400 });
  }
  try {
    const merged = await boxesForWeek(week);
    return NextResponse.json(
      {
        week,
        season: merged.season,
        pulledAt: merged.lastUpdated,
        matched: Object.keys(merged.boxes).filter((id) => Number(merged.boxes[id]?.snaps) > 0).length,
        status: merged.status,
        live: merged.live,
        source: merged.source,
        players: merged.boxes,
      },
      {
        headers: {
          "cache-control": merged.live
            ? "public, s-maxage=300, stale-while-revalidate=3600"
            : "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
