import Link from "next/link";
import { rankPerformers } from "@/lib/board";
import { playerHref } from "@/lib/desks";
import { pprCell, statLine } from "@/lib/format";
import { canonicalizeTeamsInText } from "@/lib/teams";
import type { DeskSlug, Player, WeekBox } from "@/lib/types";

type Props = {
  players: Player[];
  boxes: Record<string, WeekBox>;
  deskSlug: DeskSlug;
  blankMissing?: boolean;
};

export function WeekBoard({ players, boxes, deskSlug, blankMissing = false }: Props) {
  const performers = rankPerformers(players, boxes);
  const empty = blankMissing ? "" : "—";
  return (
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
          {performers.map((player, i) => {
            const result = boxes[player.id]?.result;
            return (
            <tr key={player.id}>
              <th scope="row">{i + 1}</th>
              <td>
                <Link href={playerHref(deskSlug, player.id)}>{player.name}</Link>
              </td>
              <td>{player.pos}</td>
              <td>{player.team}</td>
              <td>{result ? canonicalizeTeamsInText(result) : empty}</td>
              <td>{statLine(player, boxes[player.id])}</td>
              <td>{pprCell(player, boxes[player.id])}</td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
