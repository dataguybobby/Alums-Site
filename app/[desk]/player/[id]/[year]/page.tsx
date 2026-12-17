import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { GameLog } from "@/components/GameLog";
import { JsonLd } from "@/components/JsonLd";
import {
  allPlayerYearParams,
  careerYearsFor,
  getAnyPlayer,
  getHistoryPlayer,
  historyAsPlayer,
  parseSeasonYear,
  playerSeasonRows,
} from "@/lib/history";
import { isDeskSlug, playerHref, playerSeasonHref, requireDesk, schoolLabel } from "@/lib/desks";
import { showsPpr, sumSeason } from "@/lib/season";
import { countNoun } from "@/lib/grammar";
import { deskBreadcrumb, pageMetadata, playerSeasonTitle } from "@/lib/seo";
import { canonicalTeam } from "@/lib/teams";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import type { Metadata } from "next";

export const dynamic = "force-static";

export function generateStaticParams() {
  return allPlayerYearParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; id: string; year: string }>;
}): Promise<Metadata> {
  const { desk: slug, id, year: raw } = await params;
  const year = parseSeasonYear(raw);
  const player = getAnyPlayer(id);
  if (!isDeskSlug(slug) || !player || year == null) return { title: "Season not found" };
  const desk = requireDesk(slug);
  const path = playerSeasonHref(desk.slug as DeskSlug, player.id, year);
  return pageMetadata(
    playerSeasonTitle(player, desk, year),
    `${player.name} ${year} regular-season game log.`,
    path,
  );
}

export default async function PlayerSeasonPage({
  params,
}: {
  params: Promise<{ desk: string; id: string; year: string }>;
}) {
  const { desk: slug, id, year: raw } = await params;
  if (!isDeskSlug(slug)) notFound();
  const year = parseSeasonYear(raw);
  if (year == null) notFound();
  if (year === SEASON_YEAR) redirect(playerHref(slug, id));
  const desk = requireDesk(slug);
  const base = getAnyPlayer(id);
  if (!base || base.school !== desk.id) notFound();
  if (!careerYearsFor(id).includes(year)) notFound();

  const hist = getHistoryPlayer(id);
  const player = hist ? historyAsPlayer(hist, year) : base;
  const deskSlug = desk.slug as DeskSlug;
  const weekRows = playerSeasonRows(id, year);
  const totals = sumSeason(weekRows);
  const team = (hist?.seasons.find((row) => row.year === year)?.teams || [])
    .map((abbr) => canonicalTeam(abbr) || abbr)
    .join("/");
  const kickerBits = [String(year), player.pos, team].filter(Boolean);

  return (
    <>
      <JsonLd
        data={deskBreadcrumb(desk, { name: `${player.name} ${year}`, path: playerSeasonHref(deskSlug, id, year) })}
      />
      <main>
        <section className="section">
          <div className="wrap">
            <div className="profile-hero">
              <div>
                <div className="kicker">{kickerBits.join(" · ")}</div>
                <h1>
                  {player.name} {year}
                </h1>
                <p className="lede-summary">
                  {totals.games
                    ? `${player.name} has ${countNoun(totals.games, "stored game")} in the ${year} regular season.`
                    : `${player.name} has no stored snap in the ${year} regular-season boxes.`}
                </p>
                <div className="chips" style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="chip gold">{player.pos}</span>
                  {team ? <span className="chip">{team}</span> : null}
                  <span className="chip">{schoolLabel(player.school, player.yearsAtSchool)}</span>
                  <span className="chip">{countNoun(totals.games, "game")}</span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="stat">
                  <b>{totals.games}</b>
                  <span>Games with a snap</span>
                </div>
              </div>
            </div>
            <div className="section" style={{ paddingLeft: 0, paddingRight: 0 }} id="game-log">
              <div className="section-head">
                <h2>{year} game log</h2>
              </div>
              <GameLog player={player} weekRows={weekRows} pprOk={showsPpr(player)} blankMissing />
              <p className="footnote">
                Regular-season snapshots only. A bye is never a game. Missing older-season fields stay blank.
              </p>
            </div>
            <p style={{ marginTop: 24 }}>
              <Link className="more" href={playerHref(deskSlug, id)}>
                Career page →
              </Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
