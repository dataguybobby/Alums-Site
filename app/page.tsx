import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Seal } from "@/components/Seal";
import { NetworkChrome } from "@/components/SiteChrome";
import { WeekToggle } from "@/components/WeekToggle";
import { bestAtPos, cupStandings, playerPath, sundayKings } from "@/lib/board";
import { desks, schoolName } from "@/lib/desks";
import { allPlayers } from "@/lib/players";
import { pprValue } from "@/lib/scoring";
import { websiteJsonLd } from "@/lib/seo";
import { SITE_DESCRIPTION } from "@/lib/site";
import { SKILL_POSITIONS } from "@/lib/types";
import { parseBoardView } from "@/lib/nav";
import {
  availableWeeks,
  boxesForSeasonSoFar,
  boxesForWeek,
  parseWeekParam,
  resolveDefaultWeek,
} from "@/lib/weeks";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; view?: string }>;
}) {
  const params = await searchParams;
  const weeks = await availableWeeks();
  const fallback = await resolveDefaultWeek();
  const week = parseWeekParam(params.week, fallback.week, weeks);
  const seasonView = parseBoardView(params.view) === "season";
  const packed = seasonView ? null : await boxesForWeek(week);
  const boxes = seasonView ? await boxesForSeasonSoFar(weeks) : packed?.boxes || {};
  const status = packed?.status || "final";
  const cup = cupStandings(allPlayers, boxes);
  const kings = sundayKings(allPlayers, boxes);

  return (
    <NetworkChrome>
      <JsonLd data={websiteJsonLd()} />
      <main>
        <section className="hero">
          <div className="wrap">
            <p style={{ letterSpacing: ".12em", textTransform: "uppercase", fontSize: 12, color: "#FEE123", marginBottom: 10 }}>
              2026 NFL
            </p>
            <h1>Whose alumni won Sunday?</h1>
            <p className="lede" style={{ maxWidth: "54ch", marginTop: 16, fontSize: 18, lineHeight: 1.45 }}>
              One board for five college trees. Flip the week — or season so far — and every table below moves with it.
            </p>
            {status === "provisional" && !seasonView ? <p className="week-status">Week {week} provisional</p> : null}
            <div style={{ marginTop: 22 }}>
              <WeekToggle
                weeks={weeks}
                selected={week}
                hrefFor={(n) => (n === fallback.week ? "/" : `/?week=${n}`)}
                seasonHref="/?view=season"
                seasonSelected={seasonView}
                seasonLabel="Season so far"
              />
            </div>
          </div>
        </section>
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>The cup</h2>
                <p>Each school scores its top QB, top RB, top WR, and top TE. Four names, one total. Defense is not scored.</p>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Channel</th>
                    <th scope="col">School</th>
                    <th scope="col">Skill PPR</th>
                    <th scope="col">QB / RB / WR / TE</th>
                  </tr>
                </thead>
                <tbody>
                  {cup.map((s, i) => (
                    <tr key={s.slug}>
                      <th scope="row">{i + 1}</th>
                      <td>
                        <Link href={s.href}>{s.channel}</Link>
                      </td>
                      <td>{s.name}</td>
                      <td>{s.total.toFixed(1)}</td>
                      <td>
                        {s.top.map((row, idx) => (
                          <span key={row.pos}>
                            {idx ? " / " : ""}
                            {row.pos}{" "}
                            {row.player ? <Link href={playerPath(row.player)}>{row.player.name}</Link> : "-"}{" "}
                            {row.ppr == null ? "-" : row.ppr}
                          </span>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Position wars</h2>
                <p>Best alum at each skill spot. Highest PPR wears the crown.</p>
              </div>
            </div>
            <div id="pos-wars" className="grid-2">
              {SKILL_POSITIONS.map((pos) => {
                const rows = bestAtPos(allPlayers, boxes, pos);
                const crown = rows[0];
                return (
                  <article className="school-tile" key={pos}>
                    <h3>{pos}</h3>
                    <p style={{ margin: "6px 0 12px" }}>
                      {crown ? `${crown.name} - ${schoolName(crown.school || "oregon")}` : "—"}
                    </p>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th scope="col">#</th>
                            <th scope="col">Player</th>
                            <th scope="col">School</th>
                            <th scope="col">Club</th>
                            <th scope="col">PPR</th>
                            <th scope="col"> </th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((p, i) => (
                            <tr key={p.id}>
                              <th scope="row">{i + 1}</th>
                              <td>
                                <Link href={playerPath(p)}>{p.name}</Link>
                              </td>
                              <td>{schoolName(p.school || "oregon")}</td>
                              <td>{p.team}</td>
                              <td>{boxes[p.id]?.ppr != null ? boxes[p.id].ppr : "-"}</td>
                              <td>{i === 0 ? "Crown" : ""}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Sunday kings</h2>
                <p>{seasonView ? "Highest season PPR across all five desks." : "Highest single-game PPR across all five desks."}</p>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Player</th>
                    <th scope="col">Pos</th>
                    <th scope="col">School</th>
                    <th scope="col">Club</th>
                    <th scope="col">PPR</th>
                  </tr>
                </thead>
                <tbody>
                  {kings.map((p, i) => {
                    const desk = desks.find((d) => d.id === p.school);
                    return (
                      <tr key={p.id}>
                        <th scope="row">{i + 1}</th>
                        <td>
                          <Link href={playerPath(p)}>{p.name}</Link>
                        </td>
                        <td>{p.pos}</td>
                        <td>
                          <Link href={desk?.href || "/"}>{schoolName(p.school || "oregon")}</Link>
                        </td>
                        <td>{p.team}</td>
                        <td>{pprValue(boxes[p.id])}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>The desks</h2>
              </div>
            </div>
            <div className="schools-grid">
              {desks.map((d) => (
                <Link className="school-tile live" href={d.href} key={d.slug}>
                  <span className="seal-wrap lg">
                    <Seal src={d.seal} alt="" size={72} className="tile-seal" />
                  </span>
                  <span className="chip gold">{d.name}</span>
                  <h3>{d.channel}</h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </NetworkChrome>
  );
}
