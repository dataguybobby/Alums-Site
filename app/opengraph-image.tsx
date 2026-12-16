import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "The Alums — Whose alumni won Sunday?";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#111111",
          color: "#F7F3E8",
          padding: 80,
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 6, color: "#FEE123", textTransform: "uppercase" }}>
          2026 NFL
        </div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 0.95, marginTop: 18, textTransform: "uppercase" }}>
          Whose alumni won Sunday?
        </div>
        <div style={{ fontSize: 28, marginTop: 28, color: "#E8D9A0" }}>
          The Alums · five college trees, one board
        </div>
      </div>
    ),
    size,
  );
}
