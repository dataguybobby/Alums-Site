/**
 * Visual crawl speed in px/s. Matches the ProDucks desk ticker at the settled
 * 260s half-speed (track half-width 17,349.5px / 260s).
 */
export const TICKER_PX_PER_SEC = 66.7;

export function tickerDurationSeconds(copyWidthPx: number, pxPerSec = TICKER_PX_PER_SEC): number {
  if (copyWidthPx <= 0 || pxPerSec <= 0) return 0;
  return copyWidthPx / pxPerSec;
}
