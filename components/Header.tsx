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
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="wrap nav-inner">
        <Link className="brand" href="/" aria-label="The Alums home">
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
