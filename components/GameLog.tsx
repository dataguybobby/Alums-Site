import { parseBox } from "@/lib/format";
import { dash, isDef, isOl, isSt, stored } from "@/lib/scoring";
import { canonicalizeTeamsInText } from "@/lib/teams";
import { weekLabel } from "@/lib/season";
import type { Player, WeekBox } from "@/lib/types";
import type { WeekRow } from "@/lib/season";

type Props = {
  player: Player;
  weekRows: WeekRow[];
  blankMissing?: boolean;
  pprOk: boolean;
};

function cell(value: unknown, blankMissing: boolean): string {
  return blankMissing ? stored(value) : dash(value);
}

export function gameResult(box: WeekBox | undefined, blankMissing = false): string {
  const label = weekLabel(box);
  if (label === "BYE") return "BYE";
  if (label === "DNP") {
    const result = box?.result && box.result !== "-" && box.result !== "—" ? box.result : "";
    if (result) return `DNP · ${canonicalizeTeamsInText(result)}`;
    return "DNP";
  }
  return cell(box?.result, blankMissing);
}

export function GameLog({ player, weekRows, blankMissing = false, pprOk }: Props) {
  const def = isDef(player.pos);
  const ol = isOl(player.pos);
  const showRet = weekRows.some((row) => row.box?.ret && row.box.ret !== "-" && row.box.ret !== "—");
  const idleCell = (value: unknown, idle: boolean) => {
    if (idle) return blankMissing ? "" : "—";
    return cell(value, blankMissing);
  };

  return (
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
              const cmpAtt =
                parsed.cmp === "—" && parsed.att === "—"
                  ? blankMissing
                    ? ""
                    : "—"
                  : `${parsed.cmp}/${parsed.att}`;
              return (
                <tr key={row.week}>
                  <th scope="row">{row.week}</th>
                  <td>{gameResult(row.box, blankMissing)}</td>
                  <td>{cmpAtt}</td>
                  <td>{cell(parsed.pyds === "—" ? "" : parsed.pyds, blankMissing)}</td>
                  <td>{cell(parsed.ptd === "—" ? "" : parsed.ptd, blankMissing)}</td>
                  <td>{cell(parsed.pint === "—" ? "" : parsed.pint, blankMissing)}</td>
                  <td>{cell(row.box?.rush, blankMissing)}</td>
                  <td>{pprOk ? cell(row.box?.ppr, blankMissing) : blankMissing ? "" : "—"}</td>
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
              {showRet ? <th scope="col">Returns</th> : null}
              <th scope="col">PPR</th>
            </tr>
          </thead>
          <tbody>
            {weekRows.map((row) => (
              <tr key={row.week}>
                <th scope="row">{row.week}</th>
                <td>{gameResult(row.box, blankMissing)}</td>
                <td>{cell(row.box?.rush, blankMissing)}</td>
                <td>{cell(row.box?.tgt, blankMissing)}</td>
                <td>{cell(row.box?.rec, blankMissing)}</td>
                <td>{cell(row.box?.recYds, blankMissing)}</td>
                <td>{cell(row.box?.recTD, blankMissing)}</td>
                {showRet ? <td>{cell(row.box?.ret, blankMissing)}</td> : null}
                <td>{cell(row.box?.ppr, blankMissing)}</td>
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
              {showRet ? <th scope="col">Returns</th> : null}
            </tr>
          </thead>
          <tbody>
            {weekRows.map((row) => {
              const idle = weekLabel(row.box) !== "played";
              return (
                <tr key={row.week}>
                  <th scope="row">{row.week}</th>
                  <td>{gameResult(row.box, blankMissing)}</td>
                  <td>{idleCell(row.box?.def, idle)}</td>
                  <td>{idleCell(row.box?.tackles, idle)}</td>
                  <td>{idleCell(row.box?.sacks, idle)}</td>
                  <td>{idleCell(row.box?.tfl, idle)}</td>
                  <td>{idleCell(row.box?.pd, idle)}</td>
                  <td>{idleCell(row.box?.defInt, idle)}</td>
                  <td>{idleCell(row.box?.ff, idle)}</td>
                  <td>{idleCell(row.box?.qbHits, idle)}</td>
                  <td>{idleCell(row.box?.snaps, idle)}</td>
                  {showRet ? <td>{idleCell(row.box?.ret, idle)}</td> : null}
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
                  <td>{gameResult(row.box, blankMissing)}</td>
                  <td>{idleCell(row.box?.snaps, idle)}</td>
                  <td>{idleCell(row.box?.olLine, idle)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}
      {!["QB", "RB", "WR", "TE"].includes(player.pos) && !def && !ol && !isSt(player.pos) ? (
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
                <td>{gameResult(row.box, blankMissing)}</td>
                <td>{cell(row.box?.note || row.box?.kick || row.box?.olLine || row.box?.def, blankMissing)}</td>
                <td>{cell(row.box?.snaps, blankMissing)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {isSt(player.pos) ? (
        <table className="box-grid">
          <thead>
            <tr>
              <th scope="col">Wk</th>
              <th scope="col">Result</th>
              <th scope="col">Kick</th>
              <th scope="col">Punt</th>
              <th scope="col">Returns</th>
              <th scope="col">ST</th>
            </tr>
          </thead>
          <tbody>
            {weekRows.map((row) => (
              <tr key={row.week}>
                <th scope="row">{row.week}</th>
                <td>{gameResult(row.box, blankMissing)}</td>
                <td>{cell(row.box?.kick, blankMissing)}</td>
                <td>{cell(row.box?.punt, blankMissing)}</td>
                <td>{cell(row.box?.ret, blankMissing)}</td>
                <td>{cell(row.box?.st || row.box?.snaps, blankMissing)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}
