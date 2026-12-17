import { deskHref, playerHref, schoolTree, weekHref } from "./desks";
import { experienceYears } from "./experience";
import { article, countNoun, hasValue } from "./grammar";
import { getHistoryPlayer } from "./history";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SEASON_YEAR } from "./site";
import { canonicalTeam, formerPlayerBio } from "./teams";
import type { Desk, DeskSlug, Player } from "./types";
import type { Metadata } from "next";

export function absUrl(path: string): string {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function formatUpdated(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const value = iso.includes("T") ? iso : `${iso}T00:00:00Z`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function socialMeta(title: string, description: string, url: string): Pick<Metadata, "openGraph" | "twitter" | "alternates"> {
  const canonical = absUrl(url);
  return {
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: SITE_NAME,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export function deskHomeTitle(desk: Desk, year: number = SEASON_YEAR): string {
  return `${desk.name} Players in the NFL (${year}) · ${desk.channel}`;
}

export function deskHomeH1(desk: Desk, year: number = SEASON_YEAR): string {
  return `${schoolTree(desk)} in the NFL: ${year} roster`;
}

export function deskRosterTitle(desk: Desk, year: number = SEASON_YEAR): string {
  return `${schoolTree(desk)} NFL roster (${year}) · ${desk.channel}`;
}

export function deskRosterH1(desk: Desk, year: number = SEASON_YEAR): string {
  return `${schoolTree(desk)} NFL roster (${year})`;
}

export function deskStatsTitle(desk: Desk, year: number = SEASON_YEAR): string {
  return `${schoolTree(desk)} NFL stats (${year}) · ${desk.channel}`;
}

export function deskStatsH1(desk: Desk, year: number = SEASON_YEAR): string {
  return `${schoolTree(desk)} NFL stats (${year})`;
}

export function deskNewsTitle(desk: Desk): string {
  return `${schoolTree(desk)} in the NFL: news · ${desk.channel}`;
}

export function deskNewsH1(desk: Desk): string {
  return `${schoolTree(desk)} in the NFL: news`;
}

export function deskDraftTitle(desk: Desk): string {
  return `${schoolTree(desk)} NFL draft (${SEASON_YEAR}) · ${desk.channel}`;
}

export function deskDraftH1(desk: Desk): string {
  return `${schoolTree(desk)} NFL draft (${SEASON_YEAR})`;
}

export function deskShopTitle(desk: Desk): string {
  return `${schoolTree(desk)} NFL shop · ${desk.channel}`;
}

export function deskShopH1(desk: Desk): string {
  return `${schoolTree(desk)} NFL shop`;
}

export function deskAboutTitle(desk: Desk): string {
  return `About The Alums · ${desk.channel}`;
}

export function deskWeekTitle(desk: Desk, week: number, year: number = SEASON_YEAR): string {
  return `${schoolTree(desk)} NFL Week ${week} recap (${year}) · ${desk.channel}`;
}

export function deskWeekH1(desk: Desk, week: number, year: number = SEASON_YEAR): string {
  return year === SEASON_YEAR
    ? `${schoolTree(desk)} in the NFL: Week ${week} recap`
    : `${schoolTree(desk)} in the NFL: ${year} Week ${week} recap`;
}

export function playerPageTitle(player: Player, desk: Desk): string {
  const team = player.teamName || canonicalTeam(player.team) || player.team;
  const bits = [player.pos, team].filter(Boolean);
  const former = player.roster === "former" ? " · former" : "";
  return `${player.name} stats: ${bits.join(", ")}${former} · ${desk.name} alum`;
}

export function playerPageDescription(player: Player, desk: Desk): string {
  if (player.roster === "former") {
    return `${player.name} is a ${desk.name} alum who is no longer on an NFL roster.`;
  }
  return factualBio(player, desk.name) || `${player.name} is ${article(player.pos)} ${player.pos} and a ${desk.name} alum.`;
}

export function playerSeasonTitle(player: Player, desk: Desk, year: number): string {
  return `${player.name} ${year} game log · ${desk.channel}`;
}

export function pageMetadata(title: string, description: string, url: string, extra?: Metadata): Metadata {
  return {
    title: { absolute: title },
    description,
    ...socialMeta(title, description, url),
    ...extra,
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absUrl(item.path),
    })),
  };
}

export function deskBreadcrumb(desk: Desk, leaf?: { name: string; path: string }, year?: number) {
  const past = year && year !== SEASON_YEAR;
  const items = [
    { name: SITE_NAME, path: "/" },
    {
      name: past ? `${desk.channel} ${year}` : desk.channel,
      path: deskHref(desk.slug as DeskSlug, undefined, year),
    },
  ];
  if (leaf) items.push(leaf);
  return breadcrumbJsonLd(items);
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
      },
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
      },
    ],
  };
}

export function personJsonLd(player: Player, desk: Desk) {
  const person: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: player.name,
    url: absUrl(playerHref(desk.slug as DeskSlug, player.id)),
    jobTitle: player.pos,
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: desk.university,
    },
  };
  if ((player.league || "NFL") !== "CFL" && player.teamName) {
    person.memberOf = {
      "@type": "SportsTeam",
      name: player.teamName,
      sport: "American Football",
    };
  }
  return person;
}

export function factualBio(player: Player, schoolName: string): string | null {
  if (player.roster === "former") return formerBio(player, schoolName);
  const bits: string[] = [];
  const team =
    player.teamName && player.teamName !== "—"
      ? player.teamName
      : player.team && player.team !== "—"
        ? canonicalTeam(player.team)
        : "";
  if (player.pos && team) bits.push(`${player.name} is ${article(player.pos)} ${player.pos} for the ${team}.`);
  else if (player.pos) bits.push(`${player.name} is ${article(player.pos)} ${player.pos}.`);
  if (schoolName) {
    const years = player.yearsAtSchool && player.yearsAtSchool !== "—" ? ` (${player.yearsAtSchool})` : "";
    bits.push(`Played at ${schoolName}${years}.`);
  }
  const draft = player.draft;
  if (hasValue(draft) && !/^CFL/i.test(String(draft))) {
    bits.push(`Drafted ${draft}.`);
  }
  const years = experienceYears(player);
  if (years != null) {
    const league = player.league === "CFL" ? "CFL" : "NFL";
    bits.push(`${countNoun(years, "season")} in the ${league}.`);
  }
  return bits.length ? bits.join(" ") : null;
}

function formerBio(player: Player, schoolName: string): string {
  const last = getHistoryPlayer(player.id)?.seasons.at(-1);
  if (!last || !player.pos) {
    const bits = [`${player.name} was ${article(player.pos)} ${player.pos}.`, `Played at ${schoolName}.`];
    return bits.join(" ");
  }
  const team = last.teams[last.teams.length - 1] || "";
  return formerPlayerBio(player.name, player.pos, schoolName, last.year, team);
}

export function moreAlumni(players: Player[], current: Player, n = 8): Player[] {
  const pool = players.filter((p) => p.id !== current.id && (p.league || "NFL") !== "CFL");
  const same = pool.filter((p) => p.pos === current.pos);
  const rest = pool.filter((p) => p.pos !== current.pos);
  return [...same, ...rest].slice(0, n);
}

export function deskWeekPath(
  desk: Desk,
  week: number,
  currentWeek: number,
  completed: boolean,
  year?: number,
): string {
  if (year && year !== SEASON_YEAR) {
    if (week === currentWeek) return deskHref(desk.slug as DeskSlug, undefined, year);
    return weekHref(desk.slug as DeskSlug, week, year);
  }
  if (completed && week !== currentWeek) return weekHref(desk.slug as DeskSlug, week);
  if (week === currentWeek) return desk.href;
  return `${desk.href}?week=${week}`;
}
