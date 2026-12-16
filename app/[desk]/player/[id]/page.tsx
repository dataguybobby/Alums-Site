import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Ticker } from "@/components/Ticker";
import { isDeskSlug, playerHref, requireDesk, schoolLabel } from "@/lib/desks";
import { newsHref, parseBox, pprCell, tickerLine } from "@/lib/format";
import { getPlayer, newsForPlayer, playersForSchool } from "@/lib/players";
import { dash, num } from "@/lib/scoring";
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
  return {
    title: `${player.name} · ${desk.channel}`,
    description: `${player.name}, ${player.pos} for the ${player.teamName}.`,
    alternates: { canonical: playerHref(desk.slug as DeskSlug, player.id) },
  };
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
  const related = newsForPlayer(player.id);
  const ticker = playersForSchool(desk.id)
    .filter((p) => p.featured)
    .map((p) => tickerLine(p, current.boxes[p.id]));

  const seasonPass = weekRows.reduce((s, row) => s + num(parseBox(row.box, player.pos).pyds), 0);
  const seasonPassTd = weekRows.reduce((s, row) => s + num(parseBox(row.box, player.pos).ptd), 0);
  const seasonRush = weekRows.reduce((s, row) => s + num(parseBox(row.box, player.pos).ryds), 0);
  const seasonRec = weekRows.reduce((s, row) => s + num(parseBox(row.box, player.pos).rec), 0);
  const seasonRecYds = weekRows.reduce((s, row) => s + num(row.box?.recYds), 0);
  const seasonTack = weekRows.reduce((s, row) => s + num(row.box?.tackles), 0);
  const seasonSack = weekRows.reduce((s, row) => s + num(row.box?.sacks), 0);

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="roster" />
      <Ticker lines={ticker} />
      <main>
        <section className="section">
          <div className="wrap">
            <div className="profile-hero">
              <div>
                <div className="kicker">
                  {player.teamName} · #{player.jersey}
                </div>
                <h1>{player.name}</h1>
                <div className="chips" style={{ marginTop: 12, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="chip gold">{player.pos}</span>
                  <span className="chip">{player.status}</span>
                  <span className="chip">{player.draft}</span>
                  <span className="chip">{schoolLabel(player.school, player.yearsAtSchool)}</span>
                  <span className="chip">
                    {player.years ?? "—"} {player.league === "CFL" ? "CFL" : "NFL"} seasons
                  </span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="stat">
                  <b>{dash(box?.ppr)}</b>
                  <span>Week {fallback.week} PPR</span>
                </div>
              </div>
            </div>
            {player.bio ? (
              <p style={{ margin: "22px 0", maxWidth: "70ch", color: "#c5d1ca" }}>{player.bio}</p>
            ) : null}
            <div className="stat-grid">
              <div className="stat-box">
                <b>{seasonPass || player.season.passYds || "—"}</b>
                <span>Pass yds</span>
              </div>
              <div className="stat-box">
                <b>{seasonPassTd || player.season.passTD || "—"}</b>
                <span>Pass TD</span>
              </div>
              <div className="stat-box">
                <b>{seasonRush || player.season.rushYds || "—"}</b>
                <span>Rush yds</span>
              </div>
              <div className="stat-box">
                <b>{player.season.rushTD ?? "—"}</b>
                <span>Rush TD</span>
              </div>
              <div className="stat-box">
                <b>{seasonRec || player.season.rec || "—"}</b>
                <span>Receptions</span>
              </div>
              <div className="stat-box">
                <b>{seasonRecYds || player.season.recYds || "—"}</b>
                <span>Rec yds</span>
              </div>
              <div className="stat-box">
                <b>{seasonTack || player.season.tackles || "—"}</b>
                <span>Tackles</span>
              </div>
              <div className="stat-box">
                <b>{seasonSack || player.season.sacks || "—"}</b>
                <span>Sacks</span>
              </div>
            </div>
            <div className="grid-2" style={{ marginTop: 22 }}>
              <div className="card pad">
                <h3 style={{ marginBottom: 10, textTransform: "uppercase" }}>Week {fallback.week} line</h3>
                <p>
                  <b>Result:</b> {dash(box?.result)}
                </p>
                <p>
                  <b>Passing:</b> {dash(box?.pass)}
                </p>
                <p>
                  <b>Rushing:</b> {dash(box?.rush)}
                </p>
                {box?.recLine ? (
                  <p>
                    <b>Receiving:</b> {box.recLine}
                  </p>
                ) : null}
                {box?.def ? (
                  <p>
                    <b>Defense:</b> {box.def}
                  </p>
                ) : null}
              </div>
              <div className="card pad">
                <h3 style={{ marginBottom: 10, textTransform: "uppercase" }}>Fantasy</h3>
                <p>
                  <b>Week PPR:</b> {dash(box?.ppr)}
                </p>
                <p>
                  <b>Projection going in:</b> {player.fantasy?.proj ?? "—"}
                </p>
                <p>
                  <b>ADP / role:</b> {player.fantasy?.adp ?? "—"}
                </p>
                <p>
                  <b>Grade:</b> {player.fantasy?.grade ?? "—"}
                </p>
              </div>
            </div>
            <div className="section" style={{ paddingLeft: 0, paddingRight: 0 }}>
              <div className="section-head">
                <h2>{SEASON_YEAR} week box</h2>
              </div>
              <div className="table-wrap">
                <table className="box-grid">
                  <thead>
                    <tr>
                      <th scope="col">Wk</th>
                      <th scope="col">Result</th>
                      <th scope="col">C/A</th>
                      <th scope="col">Pass</th>
                      <th scope="col">pTD</th>
                      <th scope="col">INT</th>
                      <th scope="col">RuAtt</th>
                      <th scope="col">RuYds</th>
                      <th scope="col">RuTD</th>
                      <th scope="col">Rec</th>
                      <th scope="col">ReYds</th>
                      <th scope="col">ReTD</th>
                      <th scope="col">Tkl</th>
                      <th scope="col">Sk</th>
                      <th scope="col">PPR*</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weekRows.map((row) => {
                      const b = parseBox(row.box, player.pos);
                      return (
                        <tr key={row.week}>
                          <td>{row.week}</td>
                          <td>{dash(row.box?.result)}</td>
                          <td>
                            {b.cmp}/{b.att}
                          </td>
                          <td>{b.pyds}</td>
                          <td>{b.ptd}</td>
                          <td>{b.pint}</td>
                          <td>{b.ratt}</td>
                          <td>{b.ryds}</td>
                          <td>{b.rtd}</td>
                          <td>{b.rec}</td>
                          <td>{b.recy}</td>
                          <td>{b.rectd}</td>
                          <td>{b.tack}</td>
                          <td>{b.sack}</td>
                          <td>{pprCell(player, row.box)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="section-head" style={{ marginTop: 24 }}>
                <h2>News</h2>
              </div>
              {related.length ? (
                related.map((n) => (
                  <a
                    className="news-item card"
                    key={n.id}
                    href={newsHref(n)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginBottom: 8 }}
                  >
                    <small>
                      {n.tag} · {n.time}
                    </small>
                    <h4>{n.title}</h4>
                  </a>
                ))
              ) : (
                <p className="empty">No tagged stories yet.</p>
              )}
              <p style={{ marginTop: 24 }}>
                <Link className="more" href={desk.href}>
                  Back to {desk.channel} →
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer compact />
    </div>
  );
}
