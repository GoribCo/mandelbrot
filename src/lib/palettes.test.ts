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
