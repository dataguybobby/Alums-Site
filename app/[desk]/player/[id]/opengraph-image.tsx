import { ImageResponse } from "next/og";
import { OgCard } from "@/components/OgCard";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import { getAnyPlayer } from "@/lib/history";
import { playerPageTitle } from "@/lib/seo";
import { canonicalTeam } from "@/lib/teams";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PlayerOgImage({ params }: { params: Promise<{ desk: string; id: string }> }) {
  const { desk: slug, id } = await params;
  const player = getAnyPlayer(id);
  if (!isDeskSlug(slug) || !player) {
    return new ImageResponse(<OgCard kicker="The Alums" title="The Alums" background="#111111" />, size);
  }
  const desk = requireDesk(slug);
  return new ImageResponse(
    (
      <OgCard
        kicker={`${desk.channel} · ${player.pos} · ${canonicalTeam(player.team) || player.team}`}
        title={player.name}
        sub={playerPageTitle(player, desk)}
        background={desk.accent || "#111111"}
      />
    ),
    size,
  );
}
