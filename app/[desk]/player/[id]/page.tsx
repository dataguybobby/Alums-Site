import Link from "next/link";
import { notFound } from "next/navigation";
import { CareerTable, fieldsPresent, type CareerRow } from "@/components/CareerTable";
import { GameLog } from "@/components/GameLog";
import { JsonLd } from "@/components/JsonLd";
import { StatsUpdated } from "@/components/StatsUpdated";
import { playerSeasonSummary } from "@/lib/board";
import { isDeskSlug, playerHref, requireDesk, schoolLabel } from "@/lib/desks";
import { dash, isDef, isOl } from "@/lib/scoring";
import {
  allPlayerPageParams,
  careerYearsFor,
  getAnyPlayer,
  getHistoryPlayer,
  isFormerPlayer,
  lastTeamOnFile,
  playerSeasonRows,
} from "@/lib/history";
import { newsArticleHref, newsForPlayerDesk } from "@/lib/news";
import { getPlayer, playersForSchool } from "@/lib/players";
import { seasonTiles, showsPpr, sumSeason, weekIdleLabel } from "@/lib/season";
import { experienceYears } from "@/lib/experience";
import { countNoun, hasValue } from "@/lib/grammar";
import {
  deskBreadcrumb,
  factualBio,
  moreAlumni,
  pageMetadata,
  personJsonLd,
  playerPageDescription,
  playerPageTitle,
} from "@/lib/seo";
import { canonicalTeam, nflTeamName } from "@/lib/teams";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import { availableWeeks, boxesForWeek, resolveDefaultWeek } from "@/lib/weeks";
import type { Metadata } from "next";

export const revalidate = 3600;

export function generateStaticParams() {
  return allPlayerPageParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; id: string }>;
}): Promise<Metadata> {
  const { desk: slug, id } = await params;
  const player = getAnyPlayer(id);
  if (!isDeskSlug(slug) || !player) return { title: "Player not found" };
  const desk = requireDesk(slug);
  const title = playerPageTitle(player, desk);
  return pageMetadata(title, playerPageDescription(player, desk), playerHref(desk.slug as DeskSlug, player.id));
}

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ desk: string; id: string }>;
}) {
  const { desk: slug, id } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const player = getAnyPlayer(id);
  if (!player || player.school !== desk.id) notFound();

  const former = isFormerPlayer(player);
  const isCfl = (player.league || "NFL") === "CFL";
  const deskSlug = desk.slug as DeskSlug;
  const years = experienceYears(player);
  const lastTeam = lastTeamOnFile(player.id);
  const kickerTeam = former
    ? lastTeam
      ? nflTeamName(lastTeam.team, lastTeam.year)
      : ""
    : player.teamName || canonicalTeam(player.team);
  const kickerBits = [kickerTeam].filter(Boolean);
  if (hasValue(player.jersey)) kickerBits.push(`#${player.jersey}`);
  if (former) kickerBits.push("former");

  const related = getPlayer(player.id) ? newsForPlayerDesk(player) : [];
  const schoolmates = playersForSchool(desk.id);
  const relatedPlayers = moreAlumni(schoolmates, player);
  const bio = factualBio(player, desk.name);
  const pprOk = showsPpr(player);
  const def = isDef(player.pos);
  const ol = isOl(player.pos);

  let weekRows = playerSeasonRows(player.id, SEASON_YEAR);
  let fallbackWeek = 0;
  let currentBox: Awaited<ReturnType<typeof boxesForWeek>> | null = null;
  if (!former && !isCfl) {
    const weeks = await availableWeeks();
    const fallback = await resolveDefaultWeek();
    fallbackWeek = fallback.week;
    currentBox = await boxesForWeek(fallback.week);
    weekRows = await Promise.all(
      weeks.map(async (n) => {
        const packed = await boxesForWeek(n);
        return { week: n, box: packed.boxes[player.id] };
      }),
    );
  }

  const box = currentBox?.boxes[player.id];
  const summary = former
    ? formerSummary(player)
    : isCfl
      ? `${player.name} plays in the CFL. The Alums stores NFL week boxes only, so CFL stats are not tracked here.`
      : playerSeasonSummary(player, weekRows);
  const totals = sumSeason(weekRows);
  const tiles = seasonTiles(player, totals);
  const career = buildCareerRows(player, former || isCfl ? undefined : weekRows);

  return (
    <>
      <JsonLd data={deskBreadcrumb(desk, { name: player.name, path: playerHref(deskSlug, player.id) })} />
      <JsonLd data={personJsonLd(player, desk)} />
      <main>
        <section className="section">
          <div className="wrap">
            <div className="profile-hero">
              <div>
                {kickerBits.length ? <div className="kicker">{kickerBits.join(" · ")}</div> : null}
                <h1>{player.name}</h1>
                <p className="lede-summary">{summary}</p>
                {former || isCfl ? null : (
                  <StatsUpdated iso={currentBox?.lastUpdated ?? null} caption="Latest week snapshot" />
                )}
                <div className="chips" style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="chip gold">{player.pos}</span>
                  {former ? <span className="chip">No longer on an NFL roster</span> : null}
                  {!former && hasValue(player.status) ? <span className="chip">{player.status}</span> : null}
                  {hasValue(player.draft) && !/^CFL/i.test(String(player.draft)) ? (
                    <span className="chip">{player.draft}</span>
                  ) : isCfl ? (
                    <span className="chip">CFL</span>
                  ) : null}
                  <span className="chip">{schoolLabel(player.school, player.yearsAtSchool)}</span>
                  {years != null ? (
                    <span className="chip">{countNoun(years, isCfl ? "CFL season" : "NFL season")}</span>
                  ) : null}
                </div>
              </div>
              {isCfl || former ? null : (
                <div style={{ textAlign: "right" }}>
                  {pprOk ? (
                    <div className="stat">
                      <b>{dash(box?.ppr)}</b>
                      <span>Week {fallbackWeek} PPR</span>
                    </div>
                  ) : (
                    <div className="stat">
                      <b>{totals.games}</b>
                      <span>Games with a snap</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            {bio ? <p style={{ margin: "22px 0", maxWidth: "70ch", color: "#c5d1ca" }}>{bio}</p> : null}
            {isCfl ? null : (
              <>
                {former ? null : (
                  <>
                    <div className="stat-grid">
                      {tiles.map((tile) => (
                        <div className="stat-box" key={tile.label}>
                          <b>{tile.value}</b>
                          <span>{tile.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="grid-2" style={{ marginTop: 22 }}>
                      <div className="card pad">
                        <h2 style={{ marginBottom: 10, textTransform: "uppercase" }}>Week {fallbackWeek} line</h2>
                        <p>
                          <b>Result:</b> {weekField(box, box?.result)}
                        </p>
                        {player.pos === "QB" ? (
                          <>
                            <p>
                              <b>Passing:</b> {weekField(box, box?.pass)}
                            </p>
                            <p>
                              <b>Rushing:</b> {weekField(box, box?.rush)}
                            </p>
                          </>
                        ) : null}
                        {player.pos === "RB" || player.pos === "WR" || player.pos === "TE" ? (
                          <>
                            <p>
                              <b>Rushing:</b> {weekField(box, box?.rush)}
                            </p>
                            <p>
                              <b>Receiving:</b> {weekField(box, box?.recLine)}
                            </p>
                          </>
                        ) : null}
                        {def ? (
                          <p>
                            <b>Defense:</b> {weekField(box, box?.def)}
                          </p>
                        ) : null}
                        {ol ? (
                          <p>
                            <b>Snaps:</b> {weekField(box, box?.olLine || box?.snaps)}
                          </p>
                        ) : null}
                        {player.pos === "K" ? (
                          <p>
                            <b>Kicking:</b> {weekField(box, box?.kick)}
                          </p>
                        ) : null}
                        {player.pos === "P" ? (
                          <p>
                            <b>Punting:</b> {weekField(box, box?.punt)}
                          </p>
                        ) : null}
                        {box?.ret ? (
                          <p>
                            <b>Returns:</b> {weekField(box, box.ret)}
                          </p>
                        ) : null}
                        {box?.st ? (
                          <p>
                            <b>Special teams:</b> {weekField(box, box.st)}
                          </p>
                        ) : null}
                      </div>
                      <div className="card pad">
                        <h2 style={{ marginBottom: 10, textTransform: "uppercase" }}>Fantasy</h2>
                        {pprOk ? (
                          <>
                            <p>
                              <b>Week PPR:</b> {dash(box?.ppr)}
                            </p>
                            <p>
                              <b>Season PPR:</b> {totals.games ? totals.ppr : "—"}
                            </p>
                            <p className="footnote">
                              PPR is reception = 1, pass yards/25, rush/rec yards/10, TD bonuses. No projections.
                            </p>
                          </>
                        ) : (
                          <p>
                            Individual PPR is not applied to {def ? "defenders" : "this position"}. The week line is the
                            stored box, not a fantasy score.
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
                <CareerTable player={player} deskSlug={deskSlug} rows={career} />
                {former ? null : (
                  <div className="section" style={{ paddingLeft: 0, paddingRight: 0 }} id="game-log">
                    <div className="section-head">
                      <h2>{SEASON_YEAR} game log</h2>
                    </div>
                    <GameLog player={player} weekRows={weekRows} pprOk={pprOk} />
                    <p className="footnote">
                      Totals are the sum of completed-week snapshots. DNP means the club played and this file has no snap
                      or box for the player. BYE is the club bye. PPR is skill-position scoring only.
                    </p>
                  </div>
                )}
              </>
            )}
            <div className="section-head" style={{ marginTop: 24 }}>
              <h2>News</h2>
            </div>
            {related.length ? (
              related.map((n) => (
                <Link
                  className="news-item card"
                  key={n.id}
                  href={newsArticleHref(deskSlug, n)}
                  style={{ marginBottom: 8 }}
                >
                  <small>
                    {n.tag} · {n.time}
                  </small>
                  <h4>{n.title}</h4>
                </Link>
              ))
            ) : (
              <p className="empty">No tagged stories yet.</p>
            )}
            {relatedPlayers.length ? (
              <div className="more-alumni">
                <h2>More {desk.name} alumni</h2>
                <ul>
                  {relatedPlayers.map((p) => (
                    <li key={p.id}>
                      <Link href={playerHref(deskSlug, p.id)}>{p.name}</Link>
                      <span>
                        {" "}
                        · {p.pos} {canonicalTeam(p.team) || p.team}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p style={{ marginTop: 24 }}>
              <Link className="more" href={desk.href}>
                Back to {desk.channel} →
              </Link>
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

function weekField(box: Parameters<typeof weekIdleLabel>[0], value: unknown): string {
  const idle = weekIdleLabel(box);
  if (idle) return idle;
  return dash(value);
}

function formerSummary(player: ReturnType<typeof getAnyPlayer>): string {
  if (!player) return "";
  const years = careerYearsFor(player.id);
  if (!years.length) return `${player.name} is no longer on an NFL roster.`;
  const last = years[0];
  const first = years[years.length - 1];
  const span = first === last ? String(first) : `${first}–${last}`;
  return `${player.name} is no longer on an NFL roster. The Alums has ${span} regular-season boxes.`;
}

function buildCareerRows(player: NonNullable<ReturnType<typeof getAnyPlayer>>, weekRows2026?: ReturnType<typeof playerSeasonRows>): CareerRow[] {
  const hist = getHistoryPlayer(player.id);
  return careerYearsFor(player.id).map((year) => {
    const rows = year === SEASON_YEAR && weekRows2026 ? weekRows2026 : playerSeasonRows(player.id, year);
    const season = hist?.seasons.find((row) => row.year === year);
    const team =
      year === SEASON_YEAR
        ? canonicalTeam(player.team) || player.team
        : (season?.teams || []).map((abbr) => canonicalTeam(abbr) || abbr).join("/") || "";
    return {
      year,
      pos: season?.pos || player.pos,
      team,
      totals: sumSeason(rows),
      present: fieldsPresent(rows),
    };
  });
}
