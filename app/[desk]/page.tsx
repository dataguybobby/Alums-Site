import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HouseAd } from "@/components/HouseAd";
import { Seal } from "@/components/Seal";
import { Ticker } from "@/components/Ticker";
import { WeekToggle } from "@/components/WeekToggle";
import { rankPerformers } from "@/lib/board";
import { deskHref, isDeskSlug, playerHref, requireDesk } from "@/lib/desks";
import { newsHref, pprCell, statLine, tickerItem } from "@/lib/format";
import { deskCounts, newsForSchool, playersForSchool } from "@/lib/players";
import { availableWeeks, boxesForWeek, parseWeekParam, resolveDefaultWeek } from "@/lib/weeks";
import type { DeskSlug } from "@/lib/types";

export const revalidate = 3600;

export default async function DeskHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ desk: string }>;
  searchParams: Promise<{ week?: string }>;
}) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  const deskSlug = desk.slug as DeskSlug;
  const paramsWeek = await searchParams;
  const weeks = await availableWeeks();
  const fallback = await resolveDefaultWeek();
  const week = parseWeekParam(paramsWeek.week, fallback.week, weeks);
  const { boxes, status } = await boxesForWeek(week);
  const players = playersForSchool(desk.id);
  const counts = deskCounts(desk.id);
  const performers = rankPerformers(players, boxes);
  const news = newsForSchool(desk.id);
  const featured = news.find((n) => n.featured) || news[0];
  const rest = news.filter((n) => n !== featured).slice(0, 4);
  const ticker = players
    .filter((p) => p.featured || boxes[p.id])
    .map((p) => tickerItem(p, boxes[p.id]));

  const isOregon = desk.id === "oregon";

  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header variant="desk" desk={desk} active="home" />
      <Ticker items={ticker} />
      <main>
        <section className="hero compact">
          <div className="wrap hero-brand">
            <div className="hero-title">
              <Seal src={desk.seal} alt={desk.channel} size={88} className="hero-seal" priority />
              <h1>{desk.channel}</h1>
            </div>
            <div className="hero-row">
              <p className="lede">
                Sunday numbers, the week&apos;s stories, the draft board - one desk for{" "}
                {isOregon ? "ProDucks" : `${desk.name} alumni`}. Shop coming soon.
              </p>
              <div className="hero-stats">
                {isOregon ? (
                  <>
                    <div className="stat">
                      <b>{counts.active}</b>
                      <span>On 53-man rosters</span>
                    </div>
                    <div className="stat">
                      <b>{counts.practice}</b>
                      <span>Practice squad</span>
                    </div>
                    <div className="stat">
                      <b>{counts.reserve}</b>
                      <span>IR / PUP</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="stat">
                      <b>{counts.skill}</b>
                      <span>Skill names on the board</span>
                    </div>
                    <div className="stat">
                      <b>{weeks.length}</b>
                      <span>Weeks in the book</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
        <HouseAd
          kicker="House ad"
          line={`Week ${week} is posted — flip the board for every ${desk.name} alum.`}
          href={deskHref(deskSlug, "stats")}
          cta="Open the board"
        />
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>Week {week} board</h2>
                <p>
                  {isOregon
                    ? "Only players who recorded a snap. Practice-squad names stay on Players for a call-up."
                    : "Result, line, and PPR. Defense uses the club score."}
                </p>
                {status === "provisional" ? <p className="week-status">Provisional until every game is final.</p> : null}
              </div>
              <Link className="more" href={deskHref(deskSlug, "stats")}>
                Full stats →
              </Link>
            </div>
            <WeekToggle
              weeks={weeks}
              selected={week}
              hrefFor={(n) => (n === fallback.week ? desk.href : `${desk.href}?week=${n}`)}
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">Player</th>
                    <th scope="col">Pos</th>
                    <th scope="col">Pro team</th>
                    <th scope="col">Result</th>
                    <th scope="col">Line</th>
                    <th scope="col">PPR</th>
                  </tr>
                </thead>
                <tbody>
                  {performers.map((p, i) => (
                    <tr key={p.id}>
                      <td>{i + 1}</td>
                      <td>
                        <Link href={playerHref(deskSlug, p.id)}>{p.name}</Link>
                      </td>
                      <td>{p.pos}</td>
                      <td>{p.team}</td>
                      <td>{boxes[p.id]?.result || "—"}</td>
                      <td>{statLine(p, boxes[p.id])}</td>
                      <td>{pprCell(p, boxes[p.id])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        {featured ? (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="wrap">
              <div className="section-head">
                <div>
                  <h2>Top news</h2>
                </div>
                <Link className="more" href={deskHref(deskSlug, "news")}>
                  All news →
                </Link>
              </div>
              <div className="grid-2">
                <article className="card story pad">
                  <span className="tag">{featured.tag}</span>
                  <h3>
                    <a href={newsHref(featured)} target="_blank" rel="noopener noreferrer">
                      {featured.title}
                    </a>
                  </h3>
                  <p>{featured.dek}</p>
                  <p style={{ marginTop: 16, fontSize: 12, letterSpacing: ".06em", textTransform: "uppercase", color: "#8a9a91" }}>
                    {featured.time} · {featured.source || featured.author}
                  </p>
                </article>
                <div className="card news-list">
                  {rest.map((n) => (
                    <a className="news-item" key={n.id} href={newsHref(n)} target="_blank" rel="noopener noreferrer">
                      <small>
                        {n.tag} · {n.time}
                      </small>
                      <h4>{n.title}</h4>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <Footer compact />
    </div>
  );
}
