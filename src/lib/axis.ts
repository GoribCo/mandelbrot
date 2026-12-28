/** Round-numbered divisions along the edge of a chart. No React, no DOM. */
import { inDecimals, toNumber, type Fixed } from "./fixed.ts";

export interface AxisSegment {
  /** Position and length as percentages of the axis. */
  start: number;
  length: number;
  dark: boolean;
}

export interface AxisTick {
  position: number;
  label: string;
}

export function niceStep(span: number, target: number): number {
  const rough = span / target;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const lead = rough / magnitude;
  return (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10) * magnitude;
}

/** Deep in a zoom only the last digits differ, so only those are shown. */
export function tickLabel(value: number, step: number): string {
  const decimals = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  const text = value.toFixed(Math.min(decimals, 20));
  if (decimals > 5) return `…${text.slice(-4)}`;
  return Number(text) === 0 ? "0" : text.replace("-", "−");
}

export function divideAxis(
  from: number,
  to: number,
  target: number,
): { segments: AxisSegment[]; ticks: AxisTick[] } {
  const span = to - from;
  const step = niceStep(span, target);
  const first = Math.floor(from / step);
  const last = Math.ceil(to / step);
  const percent = (value: number) => Math.min(100, Math.max(0, ((value - from) / span) * 100));
  const segments: AxisSegment[] = [];
  const ticks: AxisTick[] = [];
  for (let i = first; i < last; i++) {
    const start = percent(i * step);
    segments.push({ start, length: percent((i + 1) * step) - start, dark: Math.abs(i) % 2 === 1 });
    // Leave out labels that would run off the corners.
    if (start > 3 && start < 97) ticks.push({ position: start, label: tickLabel(i * step, step) });
  }
  return { segments, ticks };
}

/** The same around an exact centre. Deep in a zoom, the bars are counted in whole steps. */
export function divideExactAxis(
  centre: Fixed,
  span: number,
  target: number,
): { segments: AxisSegment[]; ticks: AxisTick[] } {
  if (span > 1e-6) {
    const middle = toNumber(centre);
    return divideAxis(middle - span / 2, middle + span / 2, target);
  }
  const step = niceStep(span, target);
  const decimals = Math.ceil(-Math.log10(step) - 1e-9);
  /** 1, 2 or 5 of the last decimal shown. */
  const lead = BigInt(Math.round(step * 10 ** decimals));
  const nearest = inDecimals(centre, decimals) / lead;
  // More digits, for where the nearest bar lies from the centre.
  const offset = Number(nearest * lead * 1000000n - inDecimals(centre, decimals + 6)) / 1e6 / Number(lead);
  const percent = (bars: number) => Math.min(100, Math.max(0, 50 + (((offset + bars) * step) / span) * 100));
  const reach = Math.ceil(span / step / 2) + 1;
  const segments: AxisSegment[] = [];
  const ticks: AxisTick[] = [];
  for (let i = -reach; i < reach; i++) {
    const start = percent(i);
    const length = percent(i + 1) - start;
    if (length <= 0) continue;
    const bar = nearest + BigInt(i);
    segments.push({ start, length, dark: bar % 2n !== 0n });
    const digits = String(bar * lead).replace("-", "").padStart(4, "0").slice(-4);
    if (start > 3 && start < 97) ticks.push({ position: start, label: `…${digits}` });
  }
  return { segments, ticks };
}
