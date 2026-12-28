import { expect, it } from "vitest";
import { divideAxis, divideExactAxis, niceStep, tickLabel } from "./axis.ts";
import { fixed, parseFixed } from "./fixed.ts";

it("picks round steps", () => {
  expect(niceStep(3, 6)).toBeCloseTo(0.5);
  expect(niceStep(1.1, 6)).toBeCloseTo(0.2);
});
it("covers the whole axis without gaps", () => {
  const { segments } = divideAxis(-2.13, 0.87, 6);
  expect(segments[0].start).toBe(0);
  expect(segments.reduce((sum, s) => sum + s.length, 0)).toBeCloseTo(100);
  segments.slice(1).forEach((s, i) => expect(s.dark).not.toBe(segments[i].dark));
});
it("labels zero without a sign and shortens deep labels", () => {
  expect(tickLabel(-0, 0.5)).toBe("0");
  expect(tickLabel(-1.5, 0.5)).toBe("−1.5");
  expect(tickLabel(-0.74364388, 1e-8)).toBe("…4388");
});
it("divides an exact axis like an ordinary one, and goes on where that stops", () => {
  const ordinary = divideAxis(-0.7436438 - 4e-7, -0.7436438 + 4e-7, 6);
  const exact = divideExactAxis(fixed(-0.7436438), 8e-7, 6);
  expect(exact.ticks.map(({ label }) => label)).toEqual(ordinary.ticks.map(({ label }) => label));
  exact.ticks.forEach(({ position }, i) => expect(position).toBeCloseTo(ordinary.ticks[i].position, 4));
  const deep = divideExactAxis(parseFixed(`-0.${"75683768".repeat(12)}`)!, 3e-90, 6);
  expect(deep.ticks.length).toBeGreaterThan(3);
  expect(deep.segments.reduce((sum, { length }) => sum + length, 0)).toBeCloseTo(100);
  expect(new Set(deep.ticks.map(({ label }) => label)).size).toBe(deep.ticks.length);
});
