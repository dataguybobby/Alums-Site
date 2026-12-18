import { NextResponse, type NextRequest } from "next/server";
import { legacyRedirectPath } from "@/lib/player-slugs";

function redirectTo(request: NextRequest, pathname: string) {
  return NextResponse.redirect(new URL(pathname, request.nextUrl.origin), 308);
}

const NO_SLASH = new Set(["opengraph-image", "twitter-image", "icon", "apple-icon"]);

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const dest = legacyRedirectPath(pathname, searchParams.get("id"));
  if (dest) return redirectTo(request, dest);

  const last = pathname.split("/").pop() || "";
  if (NO_SLASH.has(last)) return NextResponse.next();
  if (pathname !== "/" && !pathname.endsWith("/") && !last.includes(".")) {
    return redirectTo(request, `${pathname}/`);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
