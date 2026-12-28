import { expect, it } from "vitest";
import { DEFAULT_PALETTE, colourise, findPalette, isOwnPalette, ownPaletteId } from "./palettes.ts";
import { homeView, parseView, serialiseView } from "./view.ts";

it("carries people's own colours in a link", () => {
  const id = ownPaletteId(["#FF0000", "#00ff00"], "#0000ff");
  expect(id).toBe("my-ff0000-00ff00-0000ff");
  expect(findPalette(id)).toMatchObject({ id, stops: ["#ff0000", "#00ff00"], inside: "#0000ff" });
  const query = new URLSearchParams(serialiseView(homeView("julia", id)));
  expect(parseView(query).paletteId).toBe(id);
  const out = new Uint8Array(8);
  colourise(new Float32Array([-1, 0]), new Uint8Array(2), 2, findPalette(id), false, out);
  expect([...out]).toEqual([0, 0, 255, 255, 255, 0, 0, 255]);
});

it("falls back to the usual colours for anything else", () => {
  for (const id of ["my-ff0000", "my-ff0000-00ff0g-0000ff", `my${"-ff0000".repeat(10)}`, "my-", "red"]) {
    expect(isOwnPalette(id)).toBe(false);
    expect(findPalette(id)).toBe(DEFAULT_PALETTE);
  }
});

it("lights slopes from the upper left, and leaves flat ground and land alone", () => {
  const shade = (values: number[], width: number) => {
    const out = new Uint8Array(values.length * 4);
    colourise(new Float32Array(values), new Uint8Array(values.length), width, findPalette("my-808080-808080-808080"), false, out, true);
    return [...out].filter((_, i) => i % 4 === 0);
  };
  expect(shade([5, 5, 5, 5], 2)).toEqual([128, 128, 128, 128]);
  expect(shade([-1, -1, 5, 5], 2)).toEqual([128, 128, 128, 128]);
  for (const light of shade([5, 5.1, 5.1, 5.2], 2)) expect(light).toBeGreaterThan(150);
  for (const light of shade([5.2, 5.1, 5.1, 5], 2)) expect(light).toBeLessThan(100);
  expect(parseView(new URLSearchParams(serialiseView({ ...homeView("julia"), relief: true }))).relief).toBe(true);
});
