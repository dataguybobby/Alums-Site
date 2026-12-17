import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { StaticHeader } from "@/components/StaticHeader";
import { Ticker } from "@/components/Ticker";
import { deskTickerItems, networkTickerItems } from "@/lib/ticker";
import type { Desk } from "@/lib/types";
import { boxesForWeek, resolveDefaultWeek } from "@/lib/weeks";

export async function DeskChrome({ desk, children }: { desk: Desk; children: ReactNode }) {
  const fallback = await resolveDefaultWeek();
  const { boxes } = await boxesForWeek(fallback.week);
  return (
    <div className={`page ${desk.bodyClass}`}>
      <Header desk={desk} />
      <Ticker items={deskTickerItems(desk, boxes)} />
      <div id="content">{children}</div>
      <Footer />
    </div>
  );
}

export async function NetworkChrome({ children }: { children: ReactNode }) {
  const fallback = await resolveDefaultWeek();
  const { boxes } = await boxesForWeek(fallback.week);
  return (
    <div className="page network">
      <Header />
      <Ticker items={networkTickerItems(boxes)} />
      <div id="content">{children}</div>
      <Footer />
    </div>
  );
}

export function StaticNetworkChrome({ children }: { children: ReactNode }) {
  return (
    <div className="page network">
      <StaticHeader />
      <div id="content">{children}</div>
      <Footer />
    </div>
  );
}
