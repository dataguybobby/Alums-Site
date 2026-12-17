import Link from "next/link";
import { Seal } from "@/components/Seal";
import type { Desk } from "@/lib/types";

type Props = {
  desk: Desk;
  h1: string;
  compact?: boolean;
};

export function DeskHero({ desk, h1, compact }: Props) {
  return (
    <section className={compact ? "hero compact" : "hero slim"}>
      <div className="wrap hero-title">
        <Link href={desk.href} aria-label={`${desk.channel} home`}>
          <Seal src={desk.seal} alt="" size={compact ? 88 : 72} className="hero-seal" />
        </Link>
        <h1>{h1}</h1>
      </div>
    </section>
  );
}
