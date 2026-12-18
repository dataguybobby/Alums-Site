type Props = {
  kicker: string;
  title: string;
  sub?: string;
  background: string;
};

export function OgCard({ kicker, title, sub, background }: Props) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        background,
        color: "#F7F3E8",
        padding: 80,
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 22,
          letterSpacing: 6,
          color: "#FEE123",
          textTransform: "uppercase",
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 56,
          fontWeight: 700,
          lineHeight: 1.05,
          marginTop: 18,
          textTransform: "uppercase",
        }}
      >
        {title}
      </div>
      {sub ? (
        <div style={{ display: "flex", fontSize: 28, marginTop: 24, color: "#E8D9A0" }}>{sub}</div>
      ) : null}
    </div>
  );
}
