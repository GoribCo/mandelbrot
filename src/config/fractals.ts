import type { FractalKind, FractalParams } from "../lib/formulas.ts";

export interface Place {
  /** File name of its picture, so unique within a fractal. */
  id: string;
  name: string;
  note: string;
  x: number;
  y: number;
  zoom: number;
  params?: Partial<FractalParams>;
}

export interface FractalInfo {
  slug: FractalKind;
  name: string;
  /** One line for lists and page descriptions. */
  summary: string;
  /** Paragraphs for the fractal's own page. */
  body: readonly string[];
  /** TeX source, rendered at build time. */
  formula: string;
  formulaNote: string;
  /** The part of the plane that zoom 1 must show in full. */
  home: { x: number; y: number; width: number; height: number };
  params: FractalParams;
  /** What `params.power` means here, if it can be changed. */
  power?: { label: string; min: number; max: number };
  places: readonly Place[];
}

const BASE_PARAMS: FractalParams = { juliaRe: -0.8, juliaIm: 0.156, power: 3 };

export const FRACTALS: readonly FractalInfo[] = [
  {
    slug: "mandelbrot",
    name: "Mandelbrot set",
    summary: "The map of every quadratic Julia set, with a coastline that never gets simpler.",
    body: [
      "Pick a point c on the plane. Start at zero, square, add c, and repeat. If the numbers stay small for ever, c belongs to the Mandelbrot set. If they run away, it does not.",
      "The large heart shape holds every c whose orbit settles on a single value. The disc to its left holds those that alternate between two. Each smaller bud has its own rhythm, and small copies of the whole set are scattered along the coast.",
      "The set is also an index. Take any c from it as the constant of a Julia set and you get a connected shape. Take one from outside and the Julia set falls to dust.",
    ],
    formula: String.raw`z_{n+1} = z_n^2 + c, \qquad z_0 = 0`,
    formulaNote: "Each pixel is a different c. It is in the set if |z| never passes 2.",
    home: { x: -0.65, y: 0, width: 3.1, height: 2.6 },
    params: BASE_PARAMS,
    places: [
      { id: "seahorse-valley", name: "Seahorse Valley", note: "The cleft between the heart and the disc, lined with curling tails.", x: -0.7463, y: 0.1102, zoom: 400 },
      { id: "elephant-valley", name: "Elephant Valley", note: "The notch on the right of the heart, where trunks march in single file.", x: 0.2865, y: 0.0115, zoom: 130 },
      { id: "spiral-island", name: "Spiral island", note: "A small copy of the whole set, wrapped in seahorse spirals.", x: -0.743643887037151, y: 0.13182590420533, zoom: 40000 },
    ],
  },
  {
    slug: "julia",
    name: "Julia sets",
    summary: "One constant, one shape. Move the constant slightly and the shape can shatter.",
    body: [
      "Julia sets use the same rule as the Mandelbrot set, but the roles swap. The constant c is fixed for the whole picture, and each pixel is a different starting value.",
      "There is one Julia set for every point on the plane. Some are a single connected piece, others are separate specks. The Mandelbrot set tells you which: c inside it gives a connected set.",
      "Gaston Julia and Pierre Fatou studied these sets around 1918, sixty years before anyone could draw one in detail.",
    ],
    formula: String.raw`z_{n+1} = z_n^2 + c, \qquad z_0 = \text{pixel}`,
    formulaNote: "c stays the same across the picture. In the explorer you can change it.",
    home: { x: 0, y: 0, width: 3.4, height: 2.4 },
    params: BASE_PARAMS,
    places: [
      { id: "rabbit", name: "Douady rabbit", note: "Three lobes meet at every joint, because c sits in a period-3 bud.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.123, juliaIm: 0.745 } },
      { id: "dendrite", name: "Dendrite", note: "At c = i the set has no interior at all, only branches.", x: 0, y: 0, zoom: 1, params: { juliaRe: 0, juliaIm: 1 } },
      { id: "siegel", name: "Siegel disc", note: "Orbits near the centre circle for ever and never settle.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.390541, juliaIm: -0.586788 } },
    ],
  },
  {
    slug: "burning-ship",
    name: "Burning Ship",
    summary: "Drop the minus signs before squaring, and a fleet appears.",
    body: [
      "The Burning Ship changes one thing about the Mandelbrot rule: before each squaring, both parts of z lose their sign. That fold breaks the smooth symmetry and leaves masts, rigging and straight edges.",
      "The main hull is the large shape. Sail west along the real axis and you find a smaller ship under way, with more behind it.",
      "Michael Michelitsch and Otto Rössler described it in 1992. It is nearly always shown upside down from its strict definition, because that way the ships float. This site does the same.",
    ],
    formula: String.raw`z_{n+1} = \bigl(|\operatorname{Re} z_n| + i\,|\operatorname{Im} z_n|\bigr)^2 + \bar{c}, \qquad z_0 = 0`,
    formulaNote: "The bar over c turns the picture the right way up.",
    home: { x: -0.45, y: 0.5, width: 3.6, height: 2.8 },
    params: BASE_PARAMS,
    places: [
      { id: "small-ship", name: "The small ship", note: "The best-known vessel, on the line running west from the hull.", x: -1.7605, y: 0.0325, zoom: 28 },
      { id: "rigging", name: "In the rigging", note: "Lattices of straight spars above the small ship.", x: -1.7715, y: 0.0415, zoom: 280 },
      { id: "broken-water", name: "Broken water", note: "Debris and small wrecks along the upper deck of the main hull.", x: -0.95, y: 0.9, zoom: 7 },
    ],
  },
  {
    slug: "tricorn",
    name: "Tricorn",
    summary: "A mirror flip at every step gives the set three corners.",
    body: [
      "The Tricorn reflects z across the real axis before squaring it. The result has threefold symmetry: turn it by a third of a full circle and it lands on itself.",
      "It is sometimes called the Mandelbar set, after the bar that mathematicians write over a reflected number. Small Tricorns and small Mandelbrot sets both appear along its edge.",
      "Its coast has smooth arcs that the Mandelbrot set lacks, and unlike the Mandelbrot set it is known not to be path connected.",
    ],
    formula: String.raw`z_{n+1} = \overline{z_n}^{\,2} + c, \qquad z_0 = 0`,
    formulaNote: "The bar means reflection across the real axis.",
    home: { x: -0.2, y: 0, width: 3.8, height: 3.3 },
    params: BASE_PARAMS,
    places: [
      { id: "west-horn", name: "West horn", note: "The long spit on the real axis, with islands strung along it.", x: -1.55, y: 0, zoom: 5 },
      { id: "west-island", name: "West island", note: "A complete small copy near the tip of the horn.", x: -1.7548, y: 0, zoom: 45 },
      { id: "north-horn", name: "North-east horn", note: "The same coast as the west horn, turned by a third of a circle.", x: 0.775, y: 1.342, zoom: 5 },
    ],
  },
  {
    slug: "multibrot",
    name: "Multibrot sets",
    summary: "Raise the power and the set grows another lobe.",
    body: [
      "Multibrot sets replace the square in the Mandelbrot rule with a higher power. With a power of d, the set has d − 1 large lobes arranged evenly around the centre.",
      "A cube gives two lobes, a fourth power gives three. As the power climbs, the lobes multiply and the outline closes in on a circle.",
      "The explorer lets you step the power from 3 to 8 and compare them at the same place on the plane.",
    ],
    formula: String.raw`z_{n+1} = z_n^{\,d} + c, \qquad z_0 = 0`,
    formulaNote: "d is a whole number. With d = 2 this is the Mandelbrot set.",
    home: { x: 0, y: 0, width: 2.9, height: 2.9 },
    params: BASE_PARAMS,
    power: { label: "Power", min: 3, max: 8 },
    places: [
      { id: "cube-cleft", name: "Cubic cleft", note: "The gap between the two lobes of the cubic set, lined like Elephant Valley.", x: 0.43, y: 0, zoom: 14, params: { power: 3 } },
      { id: "quartic", name: "Fourth power", note: "Three lobes, each with its own valleys.", x: 0, y: 0, zoom: 1, params: { power: 4 } },
      { id: "sextic", name: "Sixth power", note: "Five lobes, already close to a ring.", x: 0, y: 0, zoom: 1, params: { power: 6 } },
    ],
  },
  {
    slug: "newton",
    name: "Newton fractal",
    summary: "A method for finding roots, coloured by which root it finds.",
    body: [
      "Newton's method finds the roots of an equation by guessing and improving the guess. This picture runs it from every point on the plane, on the equation zⁿ = 1, and colours each point by the root it reaches.",
      "Near a root the answer is obvious. On the borders it is not: wherever two colours meet, all the others meet there too, at every scale. A tiny change to the first guess can send it to any root.",
      "Here there is no inside or outside. The shade shows how many steps the method took, so the dark seams are the slow places.",
    ],
    formula: String.raw`z_{k+1} = z_k - \frac{z_k^{\,n} - 1}{n\, z_k^{\,n-1}}, \qquad z_0 = \text{pixel}`,
    formulaNote: "n is the number of roots, evenly spaced on a circle of radius 1.",
    home: { x: 0, y: 0, width: 3.6, height: 3 },
    params: BASE_PARAMS,
    power: { label: "Number of roots", min: 3, max: 8 },
    places: [
      { id: "crossing", name: "The crossing", note: "The centre, where every chain of islands meets.", x: 0, y: 0, zoom: 2.5, params: { power: 3 } },
      { id: "chain", name: "Island chain", note: "One seam up close. Each bead is ringed by smaller beads.", x: -1.35, y: 0, zoom: 5, params: { power: 3 } },
      { id: "five-roots", name: "Five roots", note: "More roots give more seams and larger slow regions.", x: 0, y: 0, zoom: 1, params: { power: 5 } },
    ],
  },
];

export function findFractal(slug: string | null): FractalInfo | undefined {
  return FRACTALS.find((fractal) => fractal.slug === slug);
}
