import { ImageResponse } from "next/og";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import { getPlayer } from "@/lib/players";
import { playerPageTitle } from "@/lib/seo";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PlayerOgImage({ params }: { params: Promise<{ desk: string; id: string }> }) {
  const { desk: slug, id } = await params;
  const player = getPlayer(id);
  if (!isDeskSlug(slug) || !player) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", background: "#111", color: "#F7F3E8", padding: 80, fontSize: 64 }}>
          The Alums
        </div>
      ),
      size,
    );
  }
  const desk = requireDesk(slug);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: desk.accent || "#111111",
          color: "#F7F3E8",
          padding: 80,
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 6, color: "#FEE123", textTransform: "uppercase" }}>
          {desk.channel} · {player.pos} · {player.team}
        </div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.05, marginTop: 18, textTransform: "uppercase" }}>
          {player.name}
        </div>
        <div style={{ fontSize: 28, marginTop: 24, color: "#E8D9A0" }}>{playerPageTitle(player, desk)}</div>
      </div>
    ),
    size,
  );
}
