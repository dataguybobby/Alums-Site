type Props = {
  lines: string[];
};

export function Ticker({ lines }: Props) {
  if (!lines.length) return <div className="ticker" aria-hidden="true" />;
  const doubled = [...lines, ...lines];
  return (
    <div className="ticker" aria-label="Week ticker">
      <div className="ticker-track">
        {doubled.map((line, i) => (
          <span className="ticker-item" key={`${line}-${i}`}>
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}
