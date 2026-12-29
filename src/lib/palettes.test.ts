import { expect, it } from "vitest";
import {
  DEFAULT_PALETTE, colourise, findPalette, isOwnPalette, movedPaletteId, ownPaletteId, paintFlow, prepareFlow,
} from "./palettes.ts";
import { homeView } from "./view.ts";
import { parseView, serialiseView } from "./viewLink.ts";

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

it("keeps colours held in the middle of moving in a link", () => {
  expect(movedPaletteId("ember", 0.25)).toBe("ember.250");
  expect(movedPaletteId("ember.250", 1.5)).toBe("ember.500");
  expect(movedPaletteId("ember.250", 0.9999)).toBe("ember");
  expect(findPalette("ember.250")).toMatchObject({ id: "ember.250", shift: 0.25 });
  expect(findPalette("red.250")).toBe(DEFAULT_PALETTE);
  expect(parseView(new URLSearchParams(serialiseView(homeView("julia", "ember.250")))).paletteId).toBe("ember.250");
});

it("moves colours the quick way to where the exact way puts them", () => {
  const width = 40;
  const values = Float32Array.from({ length: 1600 }, (_, i) => (i % 11 === 0 ? -1 : 3 + (i % width) * 0.07 + Math.floor(i / width) * 0.05));
  const roots = Uint8Array.from(values, (_, i) => i % 5);
  for (const [id, byRoot, relief] of [["chart", false, false], ["chart", false, true], ["ember", false, false], ["twilight", false, true], ["spectrum", true, true]] as const) {
    for (const shift of [0, 0.25, 0.75]) {
      const exact = new Uint8ClampedArray(values.length * 4);
      colourise(values, roots, width, findPalette(movedPaletteId(id, shift)), byRoot, exact, relief);
      const { places, veil } = prepareFlow(values, roots, width, findPalette(id), byRoot, relief);
      const pixels = new Uint32Array(values.length);
      paintFlow(places, findPalette(id), byRoot, shift, pixels);
      const quick = new Uint8ClampedArray(pixels.buffer);
      let worst = 0;
      for (let i = 0; i < exact.length; i++) {
        const cover = veil ? veil[(i | 3)] / 255 : 0;
        const seen = i % 4 === 3 ? 255 : quick[i] * (1 - cover) + (veil?.[i] ?? 0) * cover;
        worst = Math.max(worst, Math.abs(seen - exact[i]));
      }
      expect(worst, `${id} ${shift}`).toBeLessThan(4);
    }
  }
});
