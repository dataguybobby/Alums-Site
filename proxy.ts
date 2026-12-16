import { NextResponse, type NextRequest } from "next/server";
import { canonicalPlayerId } from "@/lib/player-slugs";
import { DESK_SLUGS } from "@/lib/types";

const RESERVED = new Set([
  "roster",
  "stats",
  "news",
  "draft",
  "shop",
  "about",
  "player",
  "week",
  "fantasy",
  "players",
]);

function isDesk(value: string): boolean {
  return (DESK_SLUGS as readonly string[]).includes(value);
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 3 && isDesk(parts[0]) && parts[1] === "player") {
    const next = canonicalPlayerId(parts[2]);
    if (next !== parts[2]) {
      const url = request.nextUrl.clone();
      url.pathname = `/${parts[0]}/player/${next}/`;
      url.search = "";
      return NextResponse.redirect(url, 308);
    }
  }
  if (parts.length === 2 && isDesk(parts[0])) {
    const desk = parts[0];
    const page = parts[1];
    if (page === "player.html" || page === "player.htm") {
      const raw = searchParams.get("id");
      const url = request.nextUrl.clone();
      url.pathname = raw ? `/${desk}/player/${canonicalPlayerId(raw)}/` : `/${desk}/roster/`;
      url.search = "";
      return NextResponse.redirect(url, 308);
    }
    if (!RESERVED.has(page) && !page.includes(".")) {
      const url = request.nextUrl.clone();
      url.pathname = `/${desk}/player/${canonicalPlayerId(page)}/`;
      return NextResponse.redirect(url, 308);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/(producks|protide|probucks|prodawgs|prolions)/:path*"],
};
