import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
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
      {children}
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
      {children}
      <Footer />
    </div>
  );
}
