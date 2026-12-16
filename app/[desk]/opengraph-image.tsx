import { ImageResponse } from "next/og";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import { deskHomeH1 } from "@/lib/seo";
import { SEASON_YEAR } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function DeskOgImage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) {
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
          {SEASON_YEAR} NFL · {desk.channel}
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.05, marginTop: 18, textTransform: "uppercase" }}>
          {deskHomeH1(desk)}
        </div>
      </div>
    ),
    size,
  );
}
