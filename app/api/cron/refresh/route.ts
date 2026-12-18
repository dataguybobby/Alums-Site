import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { desks } from "@/lib/desks";
import { getCurrentWeekInfo } from "@/lib/espn";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const current = await getCurrentWeekInfo();
  revalidateTag("espn", "max");
  revalidatePath("/");
  for (const desk of desks) {
    revalidatePath(desk.href);
    revalidatePath(`${desk.href}stats`);
    revalidatePath(`${desk.href}roster`);
    revalidatePath(`${desk.href}player`, "layout");
  }
  return NextResponse.json({
    ok: true,
    week: current.week,
    status: current.status,
    revalidated: true,
  });
}
