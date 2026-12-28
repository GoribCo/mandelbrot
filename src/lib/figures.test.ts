import { describe, expect, it } from "vitest";
import { SHEETS } from "../config/sheets.ts";
import { carpetSquares, kochCorners } from "./figures.ts";

const area = (corners: [number, number][]) =>
  Math.abs(corners.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = corners[(i + 1) % corners.length];
    return sum + x * nextY - nextX * y;
  }, 0)) / 2;
const table = (id: string) => {
  const space = SHEETS.find((sheet) => sheet.id === id)!.tasks[0];
  return "rows" in space ? space.rows : [];
};
const plain = (cell: string) => Number(cell.replace("−", "-").replaceAll(" ", ""));

describe("figures", () => {
  it("draws as many squares as the carpet sheet says", () => {
    expect([0, 1, 2, 3].map((steps) => String(carpetSquares(steps).length))).toEqual(table("carpet")[0].slice(1));
  });

  it("draws as many sides as the snowflake sheet says, with the bumps outside", () => {
    expect([0, 1, 2, 3].map((steps) => String(kochCorners(steps).length))).toEqual(table("koch").map((row) => row[1]));
    // The area grows by a third at first, and stays below 8/5 of the triangle.
    expect(area(kochCorners(1)) / area(kochCorners(0))).toBeCloseTo(4 / 3);
    expect(area(kochCorners(4)) / area(kochCorners(0))).toBeLessThan(1.6);
  });
});

describe("answers in the tables", () => {
  it("follows the rule z² + c", () => {
    for (const [c, ...steps] of table("rule")) {
      steps.map(plain).reduce((z, next) => {
        expect(next).toBe(Math.round((z * z + plain(c)) * 100) / 100);
        return next;
      });
    }
  });

  it("follows the rule with complex numbers", () => {
    const read = (text: string): [number, number] => {
      const compact = text.replaceAll("−", "-").replaceAll(" ", "");
      const imaginary = compact.match(/([+-]?\d*)i$/);
      const real = imaginary ? compact.slice(0, imaginary.index) : compact;
      const factor = imaginary ? (/\d/.test(imaginary[1]) ? Number(imaginary[1]) : Number(`${imaginary[1]}1`)) : 0;
      return [Number(real || 0), factor];
    };
    for (const [c, ...steps] of table("complex")) {
      const [re, im] = read(c);
      steps.map(read).reduce(([x, y], next) => {
        expect(next.map((part) => part + 0)).toEqual([x * x - y * y + re + 0, 2 * x * y + im + 0]);
        return next;
      });
    }
  });

  it("has a gap or a figure for every row given in part", () => {
    for (const { tasks } of SHEETS) for (const space of tasks) if ("rows" in space) expect(space.given).toHaveLength(space.rows.length);
  });
});
