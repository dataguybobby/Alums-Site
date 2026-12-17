import { ImageResponse } from "next/og";
import { OgCard } from "@/components/OgCard";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import { deskHomeH1 } from "@/lib/seo";
import { SEASON_YEAR } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function DeskOgImage({ params }: { params: Promise<{ desk: string }> }) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) {
    return new ImageResponse(<OgCard kicker="The Alums" title="The Alums" background="#111111" />, size);
  }
  const desk = requireDesk(slug);
  return new ImageResponse(
    (
      <OgCard
        kicker={`${SEASON_YEAR} NFL · ${desk.channel}`}
        title={deskHomeH1(desk)}
        background={desk.accent || "#111111"}
      />
    ),
    size,
  );
}
