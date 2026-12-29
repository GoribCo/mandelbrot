/**
 * What can be changed about a fractal, besides the place and the colours. The sliders of the explorer, its links
 * and the reading of links all go by this list, so a new setting is added here once. No React, no DOM.
 */
import type { FractalInfo } from "../config/fractals.ts";
import type { FractalParams } from "../fractals/index.ts";

/** The settings that are numbers, and their names in addresses. Links that people have shared depend on these names. */
const ADDRESSES = { juliaRe: "cr", juliaIm: "ci", phoenixC: "pc", phoenixP: "pp", power: "n" } as const;
export type NumberParam = keyof typeof ADDRESSES;

export interface NumberSetting {
  param: NumberParam;
  address: string;
  min: number;
  max: number;
  step: number;
  /** A text of contents/ui/ with a gap for the letter in the formula. Without one, the fractal's own text for `power:` is meant. */
  label?: { text: "realPart" | "imaginaryPart" | "constant" | "memory"; name: string };
}

const REACH = 2;

export function numberSettings({ slug, constant, constantReach = REACH, sliders = {}, power }: FractalInfo, params: FractalParams): NumberSetting[] {
  const settings: Omit<NumberSetting, "address">[] = [];
  // In somebody's own formula, c can also be the point.
  if (constant && (slug !== "own" || params.fixed)) {
    const range = { min: -constantReach, max: constantReach, step: 0.001 };
    settings.push(
      { param: "juliaRe", ...range, label: { text: "realPart", name: constant } },
      { param: "juliaIm", ...range, label: { text: "imaginaryPart", name: constant } },
    );
  }
  for (const [param, { label, name, ...range }] of Object.entries(sliders)) settings.push({ param: param as NumberParam, ...range, label: { text: label, name } });
  if (power) settings.push({ param: "power", ...power, step: 1 });
  return settings.map((setting) => ({ ...setting, address: ADDRESSES[setting.param] }));
}
