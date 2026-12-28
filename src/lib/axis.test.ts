import { expect, it } from "vitest";
import { divideAxis, niceStep, tickLabel } from "./axis.ts";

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
