import Link from "next/link";

type Props = {
  kicker: string;
  line: string;
  href: string;
  cta: string;
};

export function HouseAd({ kicker, line, href, cta }: Props) {
  const inner = (
    <aside className="ad house">
      <small>{kicker}</small>
      <b>{line}</b>
      <span className="ad-cta">{cta} →</span>
    </aside>
  );
  return (
    <div className="wrap ad-wrap">
      {href.startsWith("mailto:") ? (
        <a href={href}>{inner}</a>
      ) : (
        <Link href={href}>{inner}</Link>
      )}
    </div>
  );
}
