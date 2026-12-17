import Link from "next/link";
import type { Desk } from "@/lib/types";
import { NavLinks } from "./NavLinks";
import { Seal } from "./Seal";

type Props = {
  desk?: Desk;
};

export function Header({ desk }: Props) {
  return (
    <header className="nav">
      <div className="wrap nav-inner">
        <Link className="brand" href="/">
          <span className="seal-wrap">
            <Seal src="/alums-seal-cream.webp" alt="" size={44} priority />
          </span>
          THE&nbsp;ALUMS
        </Link>
        <NavLinks desk={desk} />
      </div>
    </header>
  );
}
