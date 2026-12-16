type Props = {
  compact?: boolean;
};

export function Footer({ compact }: Props) {
  if (compact) {
    return (
      <footer>
        <div className="wrap">
          <p>© 2026 The Alums · Stats via nflverse / ESPN</p>
        </div>
      </footer>
    );
  }
  return (
    <footer>
      <div className="wrap">
        <p>The Alums is independent. Not affiliated with any university, the NFL, or the CFL.</p>
        <p style={{ marginTop: 8 }}>
          Tips: <a href="mailto:info@thealums.com">info@thealums.com</a>
        </p>
        <p style={{ marginTop: 8 }}>
          Stats via{" "}
          <a href="https://github.com/nflverse/nflverse-data" rel="noreferrer">
            nflverse
          </a>{" "}
          / ESPN.
        </p>
        <p style={{ marginTop: 8 }}>© 2026 The Alums</p>
      </div>
    </footer>
  );
}
