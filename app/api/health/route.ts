import { NextResponse } from "next/server";
import { ESPN_SCOREBOARD, SEASON_YEAR } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  let espn = 0;
  try {
    const res = await fetch(`${ESPN_SCOREBOARD}?seasontype=2`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    espn = res.status;
  } catch {
    espn = 0;
  }
  return NextResponse.json({
    ok: true,
    service: "alums-boxbot",
    season: SEASON_YEAR,
    espn,
  });
}
