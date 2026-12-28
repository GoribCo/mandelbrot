/** Round-numbered divisions along the edge of a chart. No React, no DOM. */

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
