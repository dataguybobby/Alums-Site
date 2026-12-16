import Link from "next/link";
import { schoolLabel } from "@/lib/desks";
import { roleLabel } from "@/lib/format";
import { dash } from "@/lib/scoring";
import type { Player, WeekBox } from "@/lib/types";

type Props = {
  player: Player;
  href: string;
  week: number;
  box: WeekBox;
};

export function PlayerCard({ player, href, week, box }: Props) {
  const years =
    player.years == null || player.years === ("" as unknown)
      ? ""
      : ` · ${player.years} yr${player.years === 1 ? "" : "s"}`;
  return (
    <Link className="player-card" href={href}>
      <div className="pc-name">{player.name}</div>
      <div className="pc-meta">
        {player.pos} · {player.teamName || player.team}
        {years}
      </div>
      <div className="chips">
        <span className="chip gold">{roleLabel(player)}</span>
        <span className="chip">{player.draft || "—"}</span>
        <span className="chip">{schoolLabel(player.school, player.yearsAtSchool)}</span>
      </div>
      <div className="pc-week">
        Week {week} PPR: {dash(box.ppr)}
      </div>
    </Link>
  );
}
