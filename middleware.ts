import { NextResponse, type NextRequest } from "next/server";
import { DESK_SLUGS } from "@/lib/types";

const RESERVED = new Set([
  "roster",
  "stats",
  "news",
  "draft",
  "shop",
  "about",
  "player",
  "fantasy",
  "players",
]);

function isDesk(value: string): boolean {
  return (DESK_SLUGS as readonly string[]).includes(value);
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 2 && isDesk(parts[0])) {
    const desk = parts[0];
    const page = parts[1];
    if (page === "player.html" || page === "player.htm") {
      const id = searchParams.get("id");
      const url = request.nextUrl.clone();
      url.pathname = id ? `/${desk}/player/${id}/` : `/${desk}/roster/`;
      url.search = "";
      return NextResponse.redirect(url, 308);
    }
    if (!RESERVED.has(page) && !page.includes(".")) {
      const url = request.nextUrl.clone();
      url.pathname = `/${desk}/player/${page}/`;
      return NextResponse.redirect(url, 308);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/(producks|protide|probucks|prodawgs|prolions)/:path*"],
};
