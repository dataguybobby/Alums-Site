import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { StatsUpdated } from "@/components/StatsUpdated";
import { playerSeasonSummary } from "@/lib/board";
import { isDeskSlug, playerHref, requireDesk, schoolLabel } from "@/lib/desks";
import { parseBox } from "@/lib/format";
import { dash, isDef, isOl } from "@/lib/scoring";
import { newsArticleHref, newsForPlayerDesk } from "@/lib/news";
import { getPlayer, playersForSchool } from "@/lib/players";
import { seasonTiles, showsPpr, sumSeason, weekLabel } from "@/lib/season";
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
import { canonicalTeam } from "@/lib/teams";
import { SEASON_YEAR } from "@/lib/site";
import type { DeskSlug } from "@/lib/types";
import { availableWeeks, boxesForWeek, resolveDefaultWeek } from "@/lib/weeks";
import type { Metadata } from "next";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string; id: string }>;
}): Promise<Metadata> {
  const { desk: slug, id } = await params;
  const player = getPlayer(id);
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
  const player = getPlayer(id);
  if (!player || player.school !== desk.id) notFound();

  const weeks = await availableWeeks();
  const fallback = await resolveDefaultWeek();
  const current = await boxesForWeek(fallback.week);
  const weekRows = await Promise.all(
    weeks.map(async (n) => {
      const packed = await boxesForWeek(n);
      return { week: n, box: packed.boxes[player.id] };
    }),
  );
  const box = current.boxes[player.id];
  const related = newsForPlayerDesk(player);
  const schoolmates = playersForSchool(desk.id);
  const relatedPlayers = moreAlumni(schoolmates, player);
  const bio = factualBio(player, desk.name);
  const summary = playerSeasonSummary(player, weekRows);
  const totals = sumSeason(weekRows);
  const tiles = seasonTiles(player, totals);
  const pprOk = showsPpr(player);
  const def = isDef(player.pos);
  const ol = isOl(player.pos);
  const isCfl = (player.league || "NFL") === "CFL";
  const years = experienceYears(player);
  const kickerBits = [player.teamName || canonicalTeam(player.team)].filter(Boolean);
  if (hasValue(player.jersey)) kickerBits.push(`#${player.jersey}`);

  return (
    <>
      <JsonLd data={deskBreadcrumb(desk, { name: player.name, path: playerHref(desk.slug as DeskSlug, player.id) })} />
      <JsonLd data={personJsonLd(player, desk)} />
      <main>
        <section className="section">
          <div className="wrap">
            <div className="profile-hero">
              <div>
                {kickerBits.length ? <div className="kicker">{kickerBits.join(" · ")}</div> : null}
                <h1>{player.name}</h1>
                <p className="lede-summary">
                  {isCfl
                    ? `${player.name} plays in the CFL. The Alums stores NFL week boxes only, so CFL stats are not tracked here.`
                    : summary}
                </p>
                {isCfl ? null : <StatsUpdated iso={current.lastUpdated} />}
                <div className="chips" style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="chip gold">{player.pos}</span>
                  {hasValue(player.status) ? <span className="chip">{player.status}</span> : null}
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
              {isCfl ? null : (
                <div style={{ textAlign: "right" }}>
                  {pprOk ? (
                    <div className="stat">
                      <b>{dash(box?.ppr)}</b>
                      <span>Week {fallback.week} PPR</span>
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
                <h2 style={{ marginBottom: 10, textTransform: "uppercase" }}>Week {fallback.week} line</h2>
                <p>
                  <b>Result:</b> {dash(box?.result)}
                </p>
                {player.pos === "QB" ? (
                  <>
                    <p>
                      <b>Passing:</b> {dash(box?.pass)}
                    </p>
                    <p>
                      <b>Rushing:</b> {dash(box?.rush)}
                    </p>
                  </>
                ) : null}
                {player.pos === "RB" || player.pos === "WR" || player.pos === "TE" ? (
                  <>
                    <p>
                      <b>Rushing:</b> {dash(box?.rush)}
                    </p>
                    <p>
                      <b>Receiving:</b> {dash(box?.recLine)}
                    </p>
                  </>
                ) : null}
                {def ? (
                  <p>
                    <b>Defense:</b> {dash(box?.def)}
                  </p>
                ) : null}
                {ol ? (
                  <p>
                    <b>Snaps:</b> {weekLabel(box) === "played" ? dash(box?.olLine || box?.snaps) : "—"}
                  </p>
                ) : null}
                {player.pos === "K" ? (
                  <p>
                    <b>Kicking:</b> {dash(box?.kick)}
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
                    <p className="footnote">PPR is reception = 1, pass yards/25, rush/rec yards/10, TD bonuses. No projections.</p>
                  </>
                ) : (
                  <p>
                    Individual PPR is not applied to {def ? "defenders" : "this position"}. The week line is the stored
                    box, not a fantasy score.
                  </p>
                )}
              </div>
            </div>
            <div className="section" style={{ paddingLeft: 0, paddingRight: 0 }}>
              <div className="section-head">
                <h2>{SEASON_YEAR} game log</h2>
              </div>
              <div className="table-wrap">
                {player.pos === "QB" ? (
                  <table className="box-grid">
                    <thead>
                      <tr>
                        <th scope="col">Wk</th>
                        <th scope="col">Result</th>
                        <th scope="col">C/A</th>
                        <th scope="col">Pass</th>
                        <th scope="col">pTD</th>
                        <th scope="col">INT</th>
                        <th scope="col">Rush</th>
                        <th scope="col">PPR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weekRows.map((row) => {
                        const parsed = parseBox(row.box, "QB");
                        return (
                          <tr key={row.week}>
                            <th scope="row">{row.week}</th>
                            <td>{gameResult(row.box)}</td>
                            <td>{parsed.cmp === "—" && parsed.att === "—" ? "—" : `${parsed.cmp}/${parsed.att}`}</td>
                            <td>{parsed.pyds}</td>
                            <td>{parsed.ptd}</td>
                            <td>{parsed.pint}</td>
                            <td>{dash(row.box?.rush)}</td>
                            <td>{pprOk ? dash(row.box?.ppr) : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : null}
                {player.pos === "RB" || player.pos === "WR" || player.pos === "TE" ? (
                  <table className="box-grid">
                    <thead>
                      <tr>
                        <th scope="col">Wk</th>
                        <th scope="col">Result</th>
                        <th scope="col">Rush</th>
                        <th scope="col">Tgt</th>
                        <th scope="col">Rec</th>
                        <th scope="col">Rec yds</th>
                        <th scope="col">Rec TD</th>
                        <th scope="col">PPR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weekRows.map((row) => (
                        <tr key={row.week}>
                          <th scope="row">{row.week}</th>
                          <td>{gameResult(row.box)}</td>
                          <td>{dash(row.box?.rush)}</td>
                          <td>{dash(row.box?.tgt)}</td>
                          <td>{dash(row.box?.rec)}</td>
                          <td>{dash(row.box?.recYds)}</td>
                          <td>{dash(row.box?.recTD)}</td>
                          <td>{dash(row.box?.ppr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                {def ? (
                  <table className="box-grid">
                    <thead>
                      <tr>
                        <th scope="col">Wk</th>
                        <th scope="col">Result</th>
                        <th scope="col">Line</th>
                        <th scope="col">Tkl</th>
                        <th scope="col">Sk</th>
                        <th scope="col">TFL</th>
                        <th scope="col">PD</th>
                        <th scope="col">INT</th>
                        <th scope="col">FF</th>
                        <th scope="col">QBH</th>
                        <th scope="col">Snaps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weekRows.map((row) => {
                        const idle = weekLabel(row.box) !== "played";
                        return (
                          <tr key={row.week}>
                            <th scope="row">{row.week}</th>
                            <td>{gameResult(row.box)}</td>
                            <td>{idle ? "—" : dash(row.box?.def)}</td>
                            <td>{idle ? "—" : dash(row.box?.tackles)}</td>
                            <td>{idle ? "—" : dash(row.box?.sacks)}</td>
                            <td>{idle ? "—" : dash(row.box?.tfl)}</td>
                            <td>{idle ? "—" : dash(row.box?.pd)}</td>
                            <td>{idle ? "—" : dash(row.box?.defInt)}</td>
                            <td>{idle ? "—" : dash(row.box?.ff)}</td>
                            <td>{idle ? "—" : dash(row.box?.qbHits)}</td>
                            <td>{idle ? "—" : dash(row.box?.snaps)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : null}
                {ol ? (
                  <table className="box-grid">
                    <thead>
                      <tr>
                        <th scope="col">Wk</th>
                        <th scope="col">Result</th>
                        <th scope="col">Snaps</th>
                        <th scope="col">Line</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weekRows.map((row) => {
                        const idle = weekLabel(row.box) !== "played";
                        return (
                          <tr key={row.week}>
                            <th scope="row">{row.week}</th>
                            <td>{gameResult(row.box)}</td>
                            <td>{idle ? "—" : dash(row.box?.snaps)}</td>
                            <td>{idle ? "—" : dash(row.box?.olLine)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : null}
                {!["QB", "RB", "WR", "TE", "K"].includes(player.pos) && !def && !ol ? (
                  <table className="box-grid">
                    <thead>
                      <tr>
                        <th scope="col">Wk</th>
                        <th scope="col">Result</th>
                        <th scope="col">Line</th>
                        <th scope="col">Snaps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weekRows.map((row) => (
                        <tr key={row.week}>
                          <th scope="row">{row.week}</th>
                          <td>{gameResult(row.box)}</td>
                          <td>{dash(row.box?.note || row.box?.kick || row.box?.olLine || row.box?.def)}</td>
                          <td>{dash(row.box?.snaps)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                {player.pos === "K" ? (
                  <table className="box-grid">
                    <thead>
                      <tr>
                        <th scope="col">Wk</th>
                        <th scope="col">Result</th>
                        <th scope="col">Kick</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weekRows.map((row) => (
                        <tr key={row.week}>
                          <th scope="row">{row.week}</th>
                          <td>{gameResult(row.box)}</td>
                          <td>{dash(row.box?.kick)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
              </div>
              <p className="footnote">
                Totals are the sum of completed-week snapshots. DNP means the club played and this file has no snap or
                box for the player. BYE is the club bye. PPR is skill-position scoring only.
              </p>
            </div>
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
                    href={newsArticleHref(desk.slug as DeskSlug, n)}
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
                        <Link href={playerHref(desk.slug as DeskSlug, p.id)}>{p.name}</Link>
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

function gameResult(box: { result?: string } | undefined): string {
  const label = weekLabel(box);
  if (label === "BYE") return "BYE";
  if (label === "DNP") return box?.result && box.result !== "-" ? `DNP · ${box.result}` : "DNP";
  return dash(box?.result);
}
