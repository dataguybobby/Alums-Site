import { ImageResponse } from "next/og";
import { OgCard } from "@/components/OgCard";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "The Alums — Whose alumni won Sunday?";

export default function OgImage() {
  return new ImageResponse(
    (
      <OgCard
        kicker="2026 NFL"
        title="Whose alumni won Sunday?"
        sub="The Alums · five college trees, one board"
        background="#111111"
      />
    ),
    size,
  );
}
