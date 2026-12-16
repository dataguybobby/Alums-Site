import { NextResponse } from "next/server";
import { allPlayers } from "@/lib/players";
import { clampWeek, buildEspnWeek } from "@/lib/espn";
import { boxesForWeek } from "@/lib/weeks";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ week: string }> }) {
  const { week: raw } = await params;
  const week = clampWeek(Number(raw));
  if (!week) {
    return NextResponse.json({ error: "week must be 1–18" }, { status: 400 });
  }
  try {
    const live = await buildEspnWeek(week, allPlayers);
    const merged = await boxesForWeek(week);
    return NextResponse.json(
      {
        week,
        season: live.season,
        pulledAt: live.pulledAt,
        games: live.games,
        matched: Object.keys(merged.boxes).filter((id) => merged.boxes[id]?.snaps).length,
        missedGames: live.missedGames,
        status: merged.status,
        players: merged.boxes,
      },
      {
        headers: {
          "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
