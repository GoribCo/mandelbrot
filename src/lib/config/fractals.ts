import { FAMILIES, FRACTALS as DATA, type SLUGS } from "../generated/fractals.ts";
import type { FractalKind, FractalParams } from "../fractals/index.ts";

/** Fractals that belong together, from contents/families/. */
export type FamilyId = (typeof FAMILIES)[number];
export { FAMILIES };

/** The numbers of the fractals, from contents/fractals/. Their texts come from i18n/index.ts. */
export interface Place {
  /** File name of its picture, so unique within a fractal. */
  id: string;
  x: number;
  y: number;
  zoom: number;
  params?: Partial<FractalParams>;
  /** Colours for the picture and its link, if not the chart ones. */
  paletteId?: string;
}

export interface FractalInfo {
  slug: FractalKind;
  family: FamilyId;
  /** TeX source, rendered at build time. */
  formula: string;
  /** The part of the plane that zoom 1 must show in full. */
  home: { x: number; y: number; width: number; height: number };
  params: FractalParams;
  /** What `params.power` means here, if it can be changed. */
  power?: { min: number; max: number };
  /** The letter for the constant in `params.juliaRe` and `juliaIm`, if the formula has one for the whole picture. */
  constant?: string;
  /** How far either part of it may go from zero, if not 2. */
  constantReach?: number;
  /** Other numbers of the formula that can be changed. `label` is a text of contents/ui/, with a gap for `name`. */
  sliders?: Partial<Record<"phoenixC" | "phoenixP", { label: "constant" | "memory"; name: string; min: number; max: number; step: number }>>;
  /** The usual step limit at zoom 1, and how many more steps for each doubling of the zoom, if not as for most. */
  steps?: { start?: number; perDoubling?: number };
  /** For shapes built in levels, each smaller than the last: how many to draw, and how many more for each doubling of the zoom. */
  levels?: { start: number; perDoubling: number; max: number };
  /** How far from zero the centre may go, if not the usual distance. */
  reach?: number;
  /** The orders of A and B on offer, if the formula takes one. The first is the default. */
  sequences?: readonly string[];
  /** The vertical axis is a second ordinary number, not an imaginary one. */
  realAxes?: boolean;
  places: readonly Place[];
}

/** For all that a fractal does not set itself. */
const BASE_PARAMS: FractalParams = {
  juliaRe: -0.8,
  juliaIm: 0.156,
  phoenixC: 0.5667,
  phoenixP: -0.5,
  power: 3,
  sequence: "AB",
  rule: "z^2 + c",
  fixed: false,
};

type Slug = (typeof SLUGS)[number];
/** An error here names a folder in contents/fractals/ that has neither a `rule:` nor a line in fractals/index.ts, or a rule without a folder. */
type Unmatched = Exclude<Slug, FractalKind> | Exclude<FractalKind, Slug | "own">;
const unmatched: [Unmatched] extends [never] ? true : Unmatched = true;
void unmatched;

type Data = Omit<FractalInfo, "params"> & { params?: Partial<FractalParams> };

export const FRACTALS: readonly FractalInfo[] = (DATA as unknown as readonly Data[]).map((data) => ({ ...data, params: { ...BASE_PARAMS, ...data.params } }));

/** Any formula that people type in the explorer. It is no fractal of the site, so it is not in the list. */
export const OWN: FractalInfo = {
  slug: "own",
  family: "mandelbrot",
  formula: "",
  home: { x: 0, y: 0, width: 4.6, height: 4 },
  params: { ...BASE_PARAMS, rule: "z^3 + c/z" },
  constant: "c",
  places: [],
};

export function findFractal(slug: string | null): FractalInfo | undefined {
  return FRACTALS.find((fractal) => fractal.slug === slug);
}
