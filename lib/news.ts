import { deskWeekSummary, rankPerformers } from "./board";
import { deskHref, getDeskBySchool, weekHref } from "./desks";
import { allNews, getPlayer, playersForSchool } from "./players";
import { SITE_NAME } from "./site";
import type { Desk, DeskSlug, NewsItem, Player } from "./types";
import { getStaticWeek, staticWeekNumbers } from "./weeks";

export function newsArticleHref(deskSlug: DeskSlug, item: NewsItem): string {
  if (item.kind === "recap" && item.week) return weekHref(deskSlug, item.week);
  if (item.slug) return `${deskHref(deskSlug, "news")}${item.slug}/`;
  return deskHref(deskSlug, "news");
}

export function editorialNews(): NewsItem[] {
  return allNews.filter((n) => n.kind !== "recap");
}

export function newsBySlug(slug: string): NewsItem | undefined {
  return editorialNews().find((n) => n.slug === slug);
}

function recapItem(desk: Desk, week: number): NewsItem | null {
  const file = getStaticWeek(week);
  if (!file) return null;
  const players = playersForSchool(desk.id);
  const boxes = file.players;
  const performers = rankPerformers(players, boxes);
  const top = performers[0];
  const dek = deskWeekSummary(desk.name, week, players, boxes);
  const playerIds = performers.slice(0, 6).map((p) => p.id);
  const title = top
    ? `${desk.name} Week ${week}: ${top.name} leads the stored box`
    : `${desk.name} Week ${week} recap`;
  const published = file.lastUpdated || undefined;
  let time = `Week ${week}`;
  if (published) {
    const date = new Date(published.includes("T") ? published : `${published}T00:00:00Z`);
    if (!Number.isNaN(date.getTime())) {
      time = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
  }
  return {
    id: `recap-${desk.id}-${week}`,
    tag: `Week ${week}`,
    title,
    dek,
    time,
    published,
    author: SITE_NAME,
    playerIds,
    school: desk.id,
    week,
    kind: "recap",
  };
}

export function recapNewsForSchool(schoolId: string): NewsItem[] {
  const desk = getDeskBySchool(schoolId);
  if (!desk) return [];
  return staticWeekNumbers()
    .slice()
    .reverse()
    .map((week) => recapItem(desk, week))
    .filter((item): item is NewsItem => Boolean(item));
}

export function newsForDesk(schoolId: string): NewsItem[] {
  const editorial = editorialNews().filter((n) => n.school === schoolId);
  return [...editorial, ...recapNewsForSchool(schoolId)];
}

export function newsForPlayerDesk(player: Player): NewsItem[] {
  const stories = editorialNews().filter((n) => n.playerIds.includes(player.id));
  const desk = getDeskBySchool(player.school);
  if (!desk) return stories;
  const recaps = recapNewsForSchool(player.school).filter((n) => n.playerIds.includes(player.id));
  return [...stories, ...recaps];
}

export function espnBoxUrl(eventId: string | undefined): string | undefined {
  if (!eventId) return undefined;
  if (!/^\d+$/.test(eventId)) return undefined;
  return `https://www.espn.com/nfl/boxscore/_/gameId/${eventId}`;
}

export function newsArticleJsonLd(item: NewsItem, desk: Desk, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.dek,
    datePublished: item.published || undefined,
    author: { "@type": "Organization", name: item.author || SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
    mainEntityOfPage: url,
    about: item.playerIds.map((id) => getPlayer(id)?.name).filter(Boolean),
  };
}

