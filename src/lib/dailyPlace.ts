/** Picks one place for each day. No React, no DOM. */
const DAY_MS = 86_400_000;

/** The number of a calendar day where the visitor is. */
export function dayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

const divisor = (a: number, b: number): number => (b ? divisor(b, a % b) : a);

/** Every one of `count` places has its turn before any comes back, with far ones on neighbouring days. */
export function placeForDay(day: number, count: number): number {
  let step = Math.max(1, Math.round(count * 0.618));
  while (divisor(step, count) !== 1) step++;
  return (((day * step) % count) + count) % count;
}
