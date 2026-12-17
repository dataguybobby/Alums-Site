import desksJson from "@/data/desks.json";
import { SEASON_YEAR } from "./site";
import { DESK_SLUGS, type Desk, type DeskSlug, type SchoolId } from "./types";

export const desks = desksJson as Desk[];

export function isDeskSlug(value: string): value is DeskSlug {
  return (DESK_SLUGS as readonly string[]).includes(value);
}

export function getDesk(slug: string): Desk | undefined {
  return desks.find((d) => d.slug === slug);
}

export function getDeskBySchool(schoolId: string): Desk | undefined {
  return desks.find((d) => d.id === schoolId);
}

export function deskHref(slug: DeskSlug, page?: string, year?: number): string {
  const past = year && year !== SEASON_YEAR ? `season/${year}/` : "";
  if (!page) return `/${slug}/${past}`;
  return `/${slug}/${past}${page}/`;
}

export function weekHref(slug: DeskSlug, week: number, year?: number): string {
  if (year && year !== SEASON_YEAR) return `/${slug}/season/${year}/week/${week}/`;
  return `/${slug}/week/${week}/`;
}

export function schoolTree(desk: Desk): string {
  return `${desk.name} ${desk.mascot}`;
}

export function playerHref(slug: DeskSlug, id: string): string {
  return `/${slug}/player/${id}/`;
}

export function playerSeasonHref(slug: DeskSlug, id: string, year: number): string {
  if (year === SEASON_YEAR) return playerHref(slug, id);
  return `/${slug}/player/${id}/${year}/`;
}

export function schoolName(schoolId: string): string {
  return getDeskBySchool(schoolId)?.name ?? schoolId;
}

export function requireDesk(slug: string): Desk {
  const desk = getDesk(slug);
  if (!desk) {
    throw new Error(`Unknown desk: ${slug}`);
  }
  return desk;
}

export function deskBodyClass(slug: DeskSlug): string {
  switch (slug) {
    case "producks":
      return "channel";
    case "protide":
      return "channel tide";
    case "probucks":
      return "channel bucks";
    case "prodawgs":
      return "channel dawgs";
    case "prolions":
      return "channel lions";
    default: {
      const _never: never = slug;
      return _never;
    }
  }
}

export function schoolLabel(schoolId: SchoolId | string, yearsAtSchool?: string): string {
  const name = schoolName(schoolId);
  if (yearsAtSchool && yearsAtSchool !== "—") return `${name} ${yearsAtSchool}`;
  return name;
}
