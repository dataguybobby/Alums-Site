import Link from "next/link";
import { schoolLabel } from "@/lib/desks";
import { roleLabel } from "@/lib/format";
import { plural } from "@/lib/grammar";
import { dash } from "@/lib/scoring";
import { experienceYears } from "@/lib/experience";
import { canonicalTeam } from "@/lib/teams";
import type { Player, WeekBox } from "@/lib/types";

type Props = {
  player: Player;
  href: string;
  week: number;
  box: WeekBox;
};

export function PlayerCard({ player, href, week, box }: Props) {
  const years = experienceYears(player);
  const yearsBit = years == null ? "" : ` · ${years} ${plural(years, "yr")}`;
  return (
    <Link className="player-card" href={href}>
      <div className="pc-name">{player.name}</div>
      <div className="pc-meta">
        {player.pos} · {player.teamName || canonicalTeam(player.team) || player.team}
        {yearsBit}
      </div>
      <div className="chips">
        <span className="chip gold">{roleLabel(player)}</span>
        {player.draft && player.draft !== "—" ? <span className="chip">{player.draft}</span> : null}
        <span className="chip">{schoolLabel(player.school, player.yearsAtSchool)}</span>
      </div>
      <div className="pc-week">
        {player.roster === "former"
          ? "No longer on an NFL roster"
          : `Week ${week} PPR: ${dash(box.ppr)}`}
      </div>
    </Link>
  );
}
