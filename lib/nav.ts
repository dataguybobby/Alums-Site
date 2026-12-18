import { SEASON_YEAR } from "./site";
import type { DeskSlug } from "./types";

export const DESK_NAV = [
  { page: undefined, label: "Home", key: "home" },
  { page: "roster", label: "Players", key: "roster" },
  { page: "stats", label: "Stats", key: "stats" },
  { page: "news", label: "News", key: "news" },
  { page: "draft", label: "Draft", key: "draft" },
  { page: "shop", label: "Shop", key: "shop" },
  { page: "about", label: "About", key: "about" },
] as const;

export type DeskNavKey = (typeof DESK_NAV)[number]["key"];

export function normalizePath(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

export function isNetworkHome(pathname: string): boolean {
  return normalizePath(pathname) === "/";
}

export function parseBoardView(raw: string | string[] | undefined): "week" | "season" {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === "season" ? "season" : "week";
}

export function deskNavYear(pathname: string, slug: DeskSlug): number | undefined {
  const path = normalizePath(pathname);
  const match = path.match(new RegExp(`^/${slug}/season/(\\d{4})/`));
  if (!match) return undefined;
  const year = Number(match[1]);
  if (!Number.isInteger(year) || year === SEASON_YEAR) return undefined;
  return year;
}

export function activeDeskNav(pathname: string, slug: DeskSlug): DeskNavKey {
  const path = normalizePath(pathname);
  const base = `/${slug}/`;
  if (!path.startsWith(base)) return "home";
  const parts = path.slice(base.length).split("/").filter(Boolean);
  let segment = parts[0] ?? "";
  if (segment === "season") segment = parts[2] ?? "";
  switch (segment) {
    case "":
    case "week":
      return "home";
    case "roster":
    case "player":
      return "roster";
    case "stats":
      return "stats";
    case "news":
      return "news";
    case "draft":
      return "draft";
    case "shop":
      return "shop";
    case "about":
      return "about";
    default:
      return "home";
  }
}
