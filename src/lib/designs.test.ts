import { describe, expect, it } from "vitest";
import { kochCorners } from "./figures.ts";
import { PLANTS, RANGES, growPlant, maxPlantSteps, plantBounds, readPlant, writePlant } from "./plant.ts";
import { BASES, LINES, MAX_CORNERS, START, addCorner, growSnowflake, lineFromStroke, maxSteps, readSnowflake, snowflakeBounds, writeSnowflake, type Base } from "./snowflake.ts";

describe("snowflakes", () => {
  it("grow into the Koch snowflake from its line", () => {
    const exact = { ...START, line: [[1 / 3, 0], [0.5, Math.sqrt(3) / 6], [2 / 3, 0]] as const };
    const grown = growSnowflake(exact, 3);
    const corners = [...kochCorners(3)];
    expect(grown.length / 2 - 1).toBe(corners.length);
    for (let i = 0; i < grown.length; i += 2)
      expect(Math.min(...corners.map(([x, y]) => Math.hypot(x - grown[i], y - grown[i + 1])))).toBeLessThan(1e-9);
  });

  it("stay closed, point outwards or inwards, and never have too many sides", () => {
    for (const base of Object.keys(BASES) as Base[]) {
      for (const line of Object.values(LINES)) {
        const steps = maxSteps({ base, line });
        expect(steps).toBeGreaterThanOrEqual(3);
        const points = growSnowflake({ base, line, inwards: false }, steps);
        expect(points.length / 2).toBeLessThanOrEqual(30_001);
        if (base === "line") continue;
        expect(points[0]).toBeCloseTo(points[points.length - 2]);
        expect(points[1]).toBeCloseTo(points[points.length - 1]);
      }
      if (base === "line") continue;
      const width = (inwards: boolean) => {
        const { left, right, top, bottom } = snowflakeBounds({ ...START, base, inwards });
        return right - left + bottom - top;
      };
      expect(width(false)).toBeGreaterThan(width(true));
    }
  });

  it("rise smoothly from one step to the next", () => {
    const [before, after] = [growSnowflake(START, 1.999), growSnowflake(START, 2)];
    expect(before.length).toBe(after.length);
    expect(Math.max(...before.map((value, i) => Math.abs(value - after[i])))).toBeLessThan(0.001);
  });

  it("take a line drawn by hand, in either direction", () => {
    const stroke = Array.from({ length: 60 }, (_, i) => [0.02 + i * 0.0163, i < 30 ? i * 0.01 : (59 - i) * 0.01] as const);
    const line = lineFromStroke(stroke)!;
    expect(line).toHaveLength(1);
    expect(line[0][0]).toBeCloseTo(0.5, 1);
    expect(line[0][1]).toBeCloseTo(0.29, 1);
    expect(lineFromStroke([...stroke].reverse())).toEqual(line);
    expect(lineFromStroke(Array.from({ length: 30 }, (_, i) => [i / 30, 0.004]))).toBeNull();
    const scribble = Array.from({ length: 200 }, (_, i) => [i / 200, 0.4 * Math.sin(i / 4)] as const);
    expect(lineFromStroke(scribble)!.length).toBeLessThanOrEqual(MAX_CORNERS);
    expect(addCorner(LINES.curls)).toHaveLength(2);
  });

  it("fit in a link", () => {
    for (const line of Object.values(LINES)) {
      const design = { base: "square", line, inwards: true, steps: 3, colours: "ember" } as const;
      expect(readSnowflake(new URLSearchParams(writeSnowflake(design)))).toEqual(design);
    }
    for (const query of ["", "l=1_2_3", "l=a_b&b=star&n=x&c=red", `l=${"1_".repeat(40)}1`]) expect(readSnowflake(new URLSearchParams(query))).toEqual(START);
    expect(readSnowflake(new URLSearchParams("n=999")).steps).toBe(maxSteps(START));
  });
});

describe("plants", () => {
  it.each(Object.entries(PLANTS))("%s stands up, and grows piece by piece", (_, plant) => {
    const pieces = growPlant(plant);
    const { left, right, top, bottom } = plantBounds(pieces);
    expect(pieces.length).toBeLessThanOrEqual(25_000);
    expect(-top).toBeGreaterThan((right - left) / 3);
    expect(bottom).toBeLessThan(-top / 3);
    expect(plant.steps).toBeLessThanOrEqual(maxPlantSteps(plant));
    for (const { from, to } of pieces) {
      expect(from).toBeLessThanOrEqual(to);
      expect(from).toBeGreaterThanOrEqual(0);
      expect(to).toBeLessThanOrEqual(1);
    }
    // Every piece starts where an older one ends.
    const ends = new Map(pieces.map(({ x2, y2, to }) => [`${x2} ${y2}`, to]));
    for (const { x1, y1, from } of pieces) if (from > 0) expect(ends.get(`${x1} ${y1}`)).toBeLessThanOrEqual(from + 1e-9);
  });

  it("look the same for the same seed only", () => {
    expect(growPlant(PLANTS.tree)).toEqual(growPlant(PLANTS.tree));
    expect(growPlant(PLANTS.tree)).not.toEqual(growPlant({ ...PLANTS.tree, seed: 4 }));
    expect(growPlant(PLANTS.fern)).toEqual(growPlant({ ...PLANTS.fern, seed: 4 }));
  });

  it("never have too many pieces", () => {
    for (const kind of ["tree", "fern"] as const) {
      const [min, max] = RANGES[kind].branches;
      for (let branches = min; branches <= max; branches++) {
        const steps = maxPlantSteps({ kind, branches });
        expect(steps).toBeGreaterThanOrEqual(3);
        expect(growPlant({ ...PLANTS[kind], branches, steps }).length).toBeLessThanOrEqual(25_000);
      }
    }
  });

  it("fit in a link", () => {
    for (const plant of Object.values(PLANTS)) {
      const design = { ...plant, colours: "night" };
      expect(readPlant(new URLSearchParams(writePlant(design)))).toEqual(design);
    }
    expect(readPlant(new URLSearchParams("k=oak&b=99&a=-5&n=50&s=")))
      .toEqual({ ...PLANTS.tree, branches: 5, angle: 5, steps: maxPlantSteps({ kind: "tree", branches: 5 }), colours: "chart" });
  });
});
