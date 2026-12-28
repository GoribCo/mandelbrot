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
  /** Colours for the picture and its link, if not the chart ones. */
  paletteId?: string;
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
  /** The letter for the constant in `params.juliaRe` and `juliaIm`, if the formula has one for the whole picture. */
  constant?: string;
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

const BASE_PARAMS: FractalParams = {
  juliaRe: -0.8,
  juliaIm: 0.156,
  phoenixC: 0.5667,
  phoenixP: -0.5,
  power: 3,
  sequence: "AB",
};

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
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^2 + c \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "Each pixel is a different c. It is in the set if |z| never passes 2.",
    home: { x: -0.65, y: 0, width: 3.1, height: 2.6 },
    params: BASE_PARAMS,
    places: [
      { id: "seahorse-valley", name: "Seahorse Valley", note: "The cleft between the heart and the disc, lined with curling tails.", x: -0.7463, y: 0.1102, zoom: 400 },
      { id: "elephant-valley", name: "Elephant Valley", note: "The notch on the right of the heart, where trunks march in single file.", x: 0.2865, y: 0.0115, zoom: 130 },
      { id: "spiral-island", name: "Spiral island", note: "A small copy of the whole set, wrapped in seahorse spirals.", x: -0.743643887037151, y: 0.13182590420533, zoom: 40000 },
      { id: "west-outpost", name: "West outpost", note: "The largest of the small copies, far out on the western spike.", x: -1.7549, y: 0, zoom: 55 },
      { id: "snow-star", name: "Snow star", note: "A crossing where feathered branches meet, each one tipped with its own star.", x: -0.374004139, y: 0.659792175, zoom: 900, paletteId: "night" },
      { id: "great-wheel", name: "The great wheel", note: "A beaded spiral deep in Seahorse Valley, turning around a single point.", x: -0.748, y: 0.1, zoom: 1200, paletteId: "ember" },
    ],
  },
  {
    slug: "julia",
    name: "Julia sets",
    summary: "One constant, one shape. Move the constant slightly and the shape can shatter.",
    body: [
      "Julia sets use the same rule as the Mandelbrot set, but the roles swap. The constant c is fixed for the whole picture, and each pixel is a different starting value.",
      "There is one Julia set for every point on the plane. Some are a single connected piece, others are separate specks. The Mandelbrot set tells you which: c inside it gives a connected set.",
      "Gaston Julia and Pierre Fatou studied these sets around 1918, decades before computers could draw them.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^2 + c \\ &z_0 = \text{pixel} \end{aligned}`,
    formulaNote: "c stays the same across the picture. In the explorer you can change it.",
    home: { x: 0, y: 0, width: 3.4, height: 2.4 },
    params: BASE_PARAMS,
    constant: "c",
    places: [
      { id: "rabbit", name: "Douady rabbit", note: "Three lobes meet at every joint, because c sits in a period-3 bud.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.123, juliaIm: 0.745 } },
      { id: "dendrite", name: "Dendrite", note: "At c = i the set has no interior at all, only branches.", x: 0, y: 0, zoom: 1, params: { juliaRe: 0, juliaIm: 1 } },
      { id: "siegel", name: "Siegel disc", note: "Orbits near the centre circle for ever and never settle.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.390541, juliaIm: -0.586788 } },
      { id: "basilica", name: "Basilica", note: "At c = −1, round domes shrink along the axis like a church and its reflection.", x: 0, y: 0, zoom: 1, params: { juliaRe: -1, juliaIm: 0 } },
      { id: "whirlpools", name: "Whirlpools", note: "With c just outside the Mandelbrot set, the pieces curl into spirals.", x: 0, y: 0, zoom: 1.1, params: { juliaRe: -0.7269, juliaIm: 0.1889 }, paletteId: "night" },
      { id: "frost-wheels", name: "Frost wheels", note: "At c = −0.4 + 0.6i, every wheel is ringed by smaller wheels.", x: 0, y: 0, zoom: 1.1, params: { juliaRe: -0.4, juliaIm: 0.6 }, paletteId: "ember" },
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
    formula: String.raw`\begin{aligned} &z_{n+1} = \bigl(|\operatorname{Re} z_n| + i\,|\operatorname{Im} z_n|\bigr)^2 + \bar{c} \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "The bar over c turns the picture the right way up.",
    home: { x: -0.45, y: 0.5, width: 3.6, height: 2.8 },
    params: BASE_PARAMS,
    places: [
      { id: "small-ship", name: "The small ship", note: "The best-known vessel, on the line running west from the hull.", x: -1.7605, y: 0.0325, zoom: 28 },
      { id: "rigging", name: "In the rigging", note: "Lattices of straight spars above the small ship.", x: -1.7715, y: 0.0415, zoom: 280 },
      { id: "broken-water", name: "Broken water", note: "Debris and small wrecks along the upper deck of the main hull.", x: -0.95, y: 0.9, zoom: 7 },
      { id: "convoy", name: "The convoy", note: "Small ships and their masts, lined up in front of the main hull.", x: -1.5, y: 0.09, zoom: 6 },
      { id: "watchtower", name: "Watchtower", note: "A lone tower on the far end of the deck, above a sheer drop.", x: 0.6778, y: 1.0639, zoom: 6 },
      { id: "sparks", name: "Sparks", note: "Ragged streaks blowing off the edge of the deck.", x: 0.741, y: 1.1271, zoom: 40, paletteId: "ember" },
    ],
  },
  {
    slug: "celtic",
    name: "Celtic",
    summary: "Fold one half of the sum, and the heart sharpens to an arrowhead.",
    body: [
      "The Celtic set squares z just as the Mandelbrot set does, then takes the minus sign off the real part of the result. The imaginary part is left alone.",
      "That single fold turns the round heart into a broad arrowhead with a sheer western cliff. Off the cliff lies a scatter of frost-like crosses, with small arrowheads hidden among them.",
      "On the real axis the fold does nothing, because the square of a real number is never negative. So along that one line, the Celtic and Mandelbrot sets agree exactly.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = |\operatorname{Re} z_n^2| + i\,\operatorname{Im} z_n^2 + c \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "Only the real part of the square loses its sign.",
    home: { x: -0.55, y: 0, width: 3.4, height: 3 },
    params: BASE_PARAMS,
    places: [
      { id: "west-arrowhead", name: "West arrowhead", note: "A complete small copy on the real axis, with frost in its wake.", x: -1.768, y: 0, zoom: 65 },
      { id: "frost-field", name: "Frost field", note: "Crosses packed so tightly that they blur into drifts.", x: -1.36, y: 0.15, zoom: 25 },
      { id: "outer-crosses", name: "Outer crosses", note: "The last outpost to the west, where the crosses stand apart.", x: -1.8, y: 0.19, zoom: 12 },
      { id: "north-spire", name: "North spire", note: "The upper tip of the arrowhead, breaking up into lattice.", x: -0.6958, y: 1.2292, zoom: 15 },
      { id: "west-gate", name: "West gate", note: "The middle of the western cliff, where a small arrowhead stands in a cove.", x: -1.404, y: 0, zoom: 6 },
      { id: "north-cape", name: "North cape", note: "Frost on one side of the point, long streaks on the other.", x: -1.2375, y: 0.2917, zoom: 6, paletteId: "night" },
    ],
  },
  {
    slug: "buffalo",
    name: "Buffalo",
    summary: "Fold both halves of the square, and a heavy, humped beast stands up.",
    body: [
      "The Buffalo goes one step further than the Celtic set. After squaring z, it takes the minus sign off both the real part and the imaginary part.",
      "What is left is a bulky, lopsided landmass with a shattered ridge along its back. The flat shore to the west grows tall, branching towers, much like the masts of the Burning Ship.",
      "Like the Burning Ship, it is drawn here upside down from its strict definition, so that it stands on its feet.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = |\operatorname{Re} z_n^2| + i\,|\operatorname{Im} z_n^2| + \bar{c} \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "The bar over c turns the picture the right way up.",
    home: { x: -0.4, y: 0.65, width: 3.6, height: 2.9 },
    params: BASE_PARAMS,
    places: [
      { id: "calf", name: "The calf", note: "A small copy of the whole beast, standing under latticed towers.", x: -1.765, y: 0.02, zoom: 38 },
      { id: "pine-forest", name: "Pine forest", note: "Branching towers of every height along the western shore.", x: -1.62, y: 0.06, zoom: 24 },
      { id: "ridge", name: "Shattered ridge", note: "The broken edge along the top of the hump.", x: -0.1, y: 1.2, zoom: 4 },
      { id: "twin-islands", name: "Twin islands", note: "Two islands adrift in the spray above the northern shore.", x: -1.0042, y: 1.5361, zoom: 6 },
      { id: "shallows", name: "The shallows", note: "Star-shaped islets scattered below the western shore.", x: -1.19045, y: -0.04983, zoom: 40 },
      { id: "cliff-climbers", name: "Cliff climbers", note: "Thickets clinging to the steep western side.", x: -1.51267, y: 0.09618, zoom: 40, paletteId: "ember" },
    ],
  },
  {
    slug: "tricorn",
    name: "Tricorn",
    summary: "A mirror flip at every step gives the set three corners.",
    body: [
      "The Tricorn reflects z across the real axis before squaring it. The result has threefold symmetry: turn it by a third of a full circle and it lands on itself.",
      "It is sometimes called the Mandelbar set, after the bar that mathematicians write over a reflected number. Small Tricorns and small Mandelbrot sets both appear along its edge.",
      "Its coast has smooth arcs that the Mandelbrot set lacks, and some of its parts cannot be joined by any path inside the set. Whether the Mandelbrot set has such parts is still an open question.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = \overline{z_n}^{\,2} + c \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "The bar means reflection across the real axis.",
    home: { x: -0.2, y: 0, width: 3.8, height: 3.3 },
    params: BASE_PARAMS,
    places: [
      { id: "west-horn", name: "West horn", note: "The long spit on the real axis, with islands strung along it.", x: -1.55, y: 0, zoom: 5 },
      { id: "west-island", name: "West island", note: "A complete small copy near the tip of the horn.", x: -1.7548, y: 0, zoom: 45 },
      { id: "north-horn", name: "North-east horn", note: "The same coast as the west horn, turned by a third of a circle.", x: 0.775, y: 1.342, zoom: 5 },
      { id: "tilted-isle", name: "Tilted isle", note: "A stretched lobe on the coast, with branches reaching out to sea.", x: -1.0651, y: 0.12604, zoom: 40 },
      { id: "shards", name: "Shards", note: "One of the smooth arcs, where the coast is pulled into long splinters.", x: 0.40156, y: -0.50417, zoom: 40 },
      { id: "sea-smoke", name: "Sea smoke", note: "Fine, drifting detail beside a small headland.", x: -1.21836, y: 0.05586, zoom: 120, paletteId: "night" },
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
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^{\,d} + c \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "d is a whole number. With d = 2 this is the Mandelbrot set.",
    home: { x: 0, y: 0, width: 2.9, height: 2.9 },
    params: BASE_PARAMS,
    power: { label: "Power", min: 3, max: 8 },
    places: [
      { id: "cube-cleft", name: "Cubic cleft", note: "The gap between the two lobes of the cubic set, lined like Elephant Valley.", x: 0.43, y: 0, zoom: 14, params: { power: 3 } },
      { id: "quartic", name: "Fourth power", note: "Three lobes, each with its own valleys.", x: 0, y: 0, zoom: 1, params: { power: 4 } },
      { id: "sextic", name: "Sixth power", note: "Five lobes, already close to a ring.", x: 0, y: 0, zoom: 1, params: { power: 6 } },
      { id: "snowdrift", name: "Snowdrift", note: "A many-armed crossing on the cubic coast, dotted with islands.", x: -0.40655, y: 0.63941, zoom: 120, params: { power: 3 } },
      { id: "octic", name: "Eighth power", note: "Seven lobes, and an outline close to a circle.", x: 0, y: 0, zoom: 1, params: { power: 8 } },
      { id: "cubic-spirals", name: "Cubic spirals", note: "Curling tails around a small lobe of the cubic set.", x: -0.080241, y: -0.782585, zoom: 400, params: { power: 3 }, paletteId: "spectrum" },
    ],
  },
  {
    slug: "phoenix",
    name: "Phoenix",
    summary: "Give the formula a memory, and it grows feathers.",
    body: [
      "Most fractals here look only at the current value of z. The Phoenix also adds in a share of the value before it, set by a second constant, p.",
      "It is a kind of Julia set: both constants are fixed for the whole picture, and each pixel is a different starting value. With p at zero, it is exactly an ordinary Julia set.",
      "Shigehiro Ushiki described it in 1988. The first view uses his constants, c = 0.5667 and p = −0.5, which give two crested birds facing each other.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^2 + c + p\,z_{n-1} \\ &z_{-1} = 0 \end{aligned}`,
    formulaNote: "The plane is turned on its side here, so that the birds stand upright.",
    home: { x: 0, y: 0, width: 3.2, height: 2.7 },
    params: BASE_PARAMS,
    places: [
      { id: "crest", name: "The crest", note: "Curling plumes on the head of the right-hand bird.", x: 0.42, y: 0.58, zoom: 12 },
      { id: "shells", name: "Twin shells", note: "With c = 0.1 and p = 0.6, the feathers wind up into beaded spirals.", x: 0, y: 0, zoom: 1.05, params: { phoenixC: 0.1, phoenixP: 0.6 } },
      { id: "crown", name: "The crown", note: "With c = −0.4 and p = 0.5, the pieces join into one crowned figure.", x: 0, y: 0, zoom: 0.8, params: { phoenixC: -0.4, phoenixP: 0.5 } },
      { id: "totem", name: "The totem", note: "With c = −0.8 and p = 0.2, diamonds stack up on the vertical axis.", x: 0, y: 0, zoom: 0.8, params: { phoenixC: -0.8, phoenixP: 0.2 } },
      { id: "ferns", name: "Four ferns", note: "With c = 0.45 and p = −0.2, the birds fall apart into curled fronds.", x: 0, y: 0, zoom: 1.1, params: { phoenixC: 0.45, phoenixP: -0.2 }, paletteId: "night" },
      { id: "plumage", name: "Plumage", note: "Hooked feathers along the inner edge of the right-hand bird.", x: 0.42, y: 0.05, zoom: 8, paletteId: "ember" },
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
    formula: String.raw`\begin{aligned} &z_{k+1} = z_k - \frac{z_k^{\,n} - 1}{n\, z_k^{\,n-1}} \\ &z_0 = \text{pixel} \end{aligned}`,
    formulaNote: "n is the number of roots, evenly spaced on a circle of radius 1.",
    home: { x: 0, y: 0, width: 3.6, height: 3 },
    params: BASE_PARAMS,
    power: { label: "Number of roots", min: 3, max: 8 },
    places: [
      { id: "crossing", name: "The crossing", note: "The centre, where every chain of islands meets.", x: 0, y: 0, zoom: 2.5, params: { power: 3 } },
      { id: "chain", name: "Island chain", note: "One seam up close. Each bead is ringed by smaller beads.", x: -1.35, y: 0, zoom: 5, params: { power: 3 } },
      { id: "five-roots", name: "Five roots", note: "More roots give more seams and larger slow regions.", x: 0, y: 0, zoom: 1, params: { power: 5 } },
      { id: "four-roots", name: "Four roots", note: "Two seams cross at the centre, one on each diagonal.", x: 0, y: 0, zoom: 1, params: { power: 4 } },
      { id: "fan", name: "The fan", note: "With five roots, a bead on a seam opens into a fan of all five colours.", x: 0.53, y: 0.38, zoom: 6, params: { power: 5 } },
      { id: "clover", name: "Clover", note: "With four roots, leaves of every colour meet at a single point.", x: 0.62, y: 0.62, zoom: 6, params: { power: 4 }, paletteId: "spectrum" },
    ],
  },
  {
    slug: "nova",
    name: "Nova",
    summary: "Newton's method, nudged off course at every step until islands appear.",
    body: [
      "Nova takes Newton's method for the equation zⁿ = 1 and adds a constant c after every step. Each pixel is a different c, and every orbit starts from 1, which is already a root.",
      "With no nudge, nothing moves. With a small one, the orbit settles close by. In some places it never settles at all, and those points are the land: a thin arc of it, a scatter of islands, and many small copies of the Mandelbrot set.",
      "Paul Derbyshire devised the formula and named it in the mid-1990s.",
    ],
    formula: String.raw`\begin{aligned} &z_{k+1} = z_k - \frac{z_k^{\,n} - 1}{n\, z_k^{\,n-1}} + c \\ &z_0 = 1 \end{aligned}`,
    formulaNote: "Water is where z settles on one value, and its colour shows how many steps that took.",
    home: { x: -0.35, y: 0, width: 2.4, height: 1.8 },
    params: BASE_PARAMS,
    power: { label: "Power", min: 3, max: 8 },
    places: [
      { id: "north-tip", name: "North tip", note: "Where the long arc of land ends, curling over at its point.", x: 0.27, y: 0.53, zoom: 14 },
      { id: "bubbles", name: "Bubbles", note: "Round pools packed against the largest island on the northern arc.", x: -0.28, y: 0.36, zoom: 25 },
      { id: "west-gate", name: "West gate", note: "The left end of the main island, facing a field of broken shapes.", x: -0.565, y: 0, zoom: 30 },
      { id: "west-chain", name: "Western chain", note: "Small islands strung along the axis, each inside its own ripples.", x: -0.75, y: 0, zoom: 10 },
      { id: "fourth-power", name: "Fourth power", note: "With a power of 4, forked chains run out from the northern arc.", x: -0.3, y: 0.35, zoom: 4, params: { power: 4 }, paletteId: "night" },
      { id: "comet", name: "The comet", note: "A bright head on the axis, with a tail of fragments behind it.", x: -0.63, y: 0, zoom: 40, paletteId: "ember" },
    ],
  },
  {
    slug: "magnet",
    name: "Magnet",
    summary: "A formula from the physics of magnets, full of round pools and hidden Mandelbrot sets.",
    body: [
      "Heat a magnet far enough and it stops being one. That change can be studied with simplified models, and one of them leads to this formula. The physicists Derrida, De Seze and Itzykson showed in 1983 that repeating it draws a Julia set.",
      "This is the map version, where each pixel is a different c and every orbit starts from zero. An orbit can run away, or it can settle on 1. In the model those two endings stand for a magnet and for a material too hot to be one.",
      "Both endings are drawn as water. Land is where the orbit does neither, and its coast looks strikingly like that of the Mandelbrot set.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = \left( \frac{z_n^2 + c - 1}{2 z_n + c - 2} \right)^{2} \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "This is the type 1 Magnet. A second, longer formula is called type 2.",
    home: { x: 1.2, y: 0, width: 5, height: 4.4 },
    params: BASE_PARAMS,
    places: [
      { id: "headland", name: "The headland", note: "A round bud on the main island, much like those of the Mandelbrot set.", x: 1.62, y: 1, zoom: 12 },
      { id: "narrows", name: "The narrows", note: "Two pools touch at a single point on the axis.", x: 1.7, y: 0, zoom: 14 },
      { id: "east-gate", name: "East gate", note: "The thin wall between the largest pool and the open water outside.", x: 2.95, y: 0, zoom: 20 },
      { id: "pools", name: "Four pools", note: "Smooth pools crowd together, with smaller ones in every gap.", x: 2.6, y: 1.1, zoom: 12 },
      { id: "dark-moon", name: "Dark moon", note: "The round bud on top of the main island, ringed by smaller ones.", x: 0.45, y: 1.25, zoom: 10, paletteId: "night" },
      { id: "lagoon", name: "The lagoon", note: "Pools between the main island and the great eastern one, with specks of land among them.", x: 1.9, y: 0.75, zoom: 10, paletteId: "twilight" },
    ],
  },
  {
    slug: "lyapunov",
    name: "Lyapunov",
    summary: "A map of order and chaos in a simple model of a growing population.",
    body: [
      "Start with a rule for a population that grows, then runs short of food. How it behaves depends on its growth rate. A Lyapunov fractal switches between two rates, A and B, in a fixed order. A runs across the chart and B runs up it.",
      "Some pairs of rates settle into a steady pattern. Those are the water, and the curves running through it are where the pattern settles fastest. Other pairs never settle, and a tiny difference at the start grows until nothing can be predicted. That chaos is the land.",
      "Mario Markus and Benno Hess published the idea in 1989. It is named after Aleksandr Lyapunov, whose exponent measures how quickly small differences grow or fade.",
    ],
    formula: String.raw`\begin{aligned} &x_{n+1} = r_n x_n (1 - x_n) \\ &\lambda = \lim_{N \to \infty} \frac{1}{N} \sum_{n=1}^{N} \ln \lvert r_n (1 - 2 x_n) \rvert \end{aligned}`,
    formulaNote: "r takes the values A and B in turn. Water is where λ is below zero. Both axes are ordinary numbers.",
    home: { x: 2.8, y: 3.1, width: 2.4, height: 1.8 },
    params: BASE_PARAMS,
    sequences: ["AB", "AAB", "AABB", "AABAB", "BBBBBBAAAAAA"],
    realAxes: true,
    places: [
      { id: "swallows", name: "Swallows", note: "Small winged patches of order, repeating as they shrink into chaos.", x: 3.2, y: 3.75, zoom: 6 },
      { id: "pairs", name: "In pairs", note: "With the order AABB, wide basins meet at a crossing.", x: 3.1, y: 3.4, zoom: 2, params: { sequence: "AABB" } },
      { id: "sails", name: "Sails", note: "Tall smooth shapes lean together, for the order AABAB.", x: 3.3, y: 3.4, zoom: 5, params: { sequence: "AABAB" } },
      { id: "crossing-bands", name: "Crossing bands", note: "Bands of order cut straight across the chaos and pass over each other.", x: 3.55, y: 3.05, zoom: 8, params: { sequence: "AABAB" } },
      { id: "night-bloom", name: "Night bloom", note: "Curves fan out from one point, for six Bs followed by six As.", x: 3.6, y: 3.25, zoom: 8, params: { sequence: "BBBBBBAAAAAA" }, paletteId: "night" },
      { id: "forge", name: "The forge", note: "Glowing curves cross and part again, for the order AAB.", x: 3.45, y: 3.5, zoom: 8, params: { sequence: "AAB" }, paletteId: "ember" },
    ],
  },
  {
    slug: "spider",
    name: "Spider",
    summary: "A Mandelbrot rule whose constant will not sit still.",
    body: [
      "The Spider starts like the Mandelbrot set: square z and add c. Then it changes c as well, halving it and adding the new z. The next step uses that new c.",
      "The moving constant pulls the round buds of the Mandelbrot set into long curved legs. They spread from one point on the right, and each leg carries smaller sets of legs along its edge.",
      "It is a favourite of older fractal programs, and one of the few formulas here where two numbers change at every step.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^2 + c_n \\ &c_{n+1} = \tfrac{1}{2} c_n + z_{n+1} \end{aligned}`,
    formulaNote: "Both z₀ = 0 and c₀ = the pixel. Land is where z stays small for ever.",
    home: { x: -0.5, y: 0, width: 4.4, height: 3.4 },
    params: BASE_PARAMS,
    places: [
      { id: "hub", name: "The hub", note: "Every leg starts from this point, in tighter and tighter arches.", x: 0.03, y: 0, zoom: 9.1 },
      { id: "legs", name: "Legs", note: "Long curved bars of land with deep channels between them.", x: 0.05, y: 0.45, zoom: 5.7 },
      { id: "west-notch", name: "West notch", note: "Channels pinch the western arm until it almost breaks.", x: -1.55, y: 0, zoom: 7.6 },
      { id: "west-ribs", name: "Western ribs", note: "Further out along the same arm, the pinches repeat.", x: -1.75, y: 0, zoom: 13 },
      { id: "south-bay", name: "South bay", note: "Open water between two legs, both fringed with tiny spiders.", x: -0.5, y: -0.7, zoom: 9.1 },
      { id: "ridge", name: "The ridge", note: "Small copies of the whole hub stand along the northern shore.", x: -0.45, y: 0.75, zoom: 18, paletteId: "ember" },
    ],
  },
  {
    slug: "lambda",
    name: "Lambda",
    summary: "The Mandelbrot set in disguise, drawn from a formula for population growth.",
    body: [
      "This is the population rule behind the Lyapunov fractal, with one growth rate instead of two, and with complex numbers allowed. The rate is written λ, the Greek letter lambda, and each pixel is a different λ.",
      "Two equal discs touch at λ = 1, and each is ringed with buds. The buds are the same as those of the Mandelbrot set, because one formula can be turned into the other. Two values of λ lead to each c, which is why everything here appears twice.",
      "Benoit Mandelbrot published a study of this formula in 1980. The part along the real axis from 1 to 4 is the logistic map, one of the best-known examples of chaos.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = \lambda\, z_n (1 - z_n) \\ &z_0 = \tfrac{1}{2} \end{aligned}`,
    formulaNote: "It matches the Mandelbrot set at c = λ/2 − λ²/4.",
    home: { x: 1, y: 0, width: 7, height: 4.6 },
    params: BASE_PARAMS,
    places: [
      { id: "east-bud", name: "East bud", note: "The way to chaos along the axis: each disc is smaller than the last.", x: 3.45, y: 0, zoom: 14 },
      { id: "strait", name: "The strait", note: "A round bud meets the eastern disc, with fringed water on both sides.", x: 2.5, y: 0.87, zoom: 20 },
      { id: "north-bud", name: "North bud", note: "A bud on top of the eastern disc, wreathed in branches.", x: 2, y: 1.02, zoom: 23 },
      { id: "west-bud", name: "West bud", note: "The mirror image of the eastern bud, on the other disc.", x: -1.35, y: 0, zoom: 14 },
      { id: "cove", name: "The cove", note: "Coral-like branches close in on a narrow gap.", x: -0.6, y: 0.85, zoom: 23 },
      { id: "reef", name: "The reef", note: "Buds climb the eastern shore, each with its own spray.", x: 3.05, y: 0.35, zoom: 20, paletteId: "night" },
    ],
  },
  {
    slug: "perpendicular-ship",
    name: "Perpendicular Burning Ship",
    summary: "The Burning Ship with only half of its fold.",
    body: [
      "The Burning Ship makes both parts of z positive before each squaring. This relative does so only for the imaginary part, and leaves the real part alone.",
      "That is enough to give straight masts and torn edges, but the hull changes completely. It has a rounded back, and a long tail that sweeps down to the right.",
      "Along the western spike there are small ships with rigging, much like those of the original.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = \left( \operatorname{Re} z_n + i\,\lvert \operatorname{Im} z_n \rvert \right)^2 + c \\ &z_0 = 0 \end{aligned}`,
    formulaNote: "Each pixel is a different c. Some programs draw it upside down.",
    home: { x: -0.5, y: -0.1, width: 3.6, height: 3 },
    params: BASE_PARAMS,
    places: [
      { id: "torn-coast", name: "Torn coast", note: "Where the back of the hull meets the water, the land breaks into shreds.", x: -0.55, y: 0.62, zoom: 5.7 },
      { id: "west-fleet", name: "Western fleet", note: "Small ships strung along the spike, growing towards the hull.", x: -1.65, y: 0, zoom: 5.7 },
      { id: "tail", name: "The tail", note: "The long tail narrows to a thread, with one last island beyond.", x: 0.75, y: -1.1, zoom: 6.7 },
      { id: "arch", name: "The arch", note: "A fringed arch hangs over the bay on the northern shore.", x: 0.1, y: 0.85, zoom: 13 },
      { id: "tall-ship", name: "Tall ship", note: "A ship with layered masts, leaning into the wind.", x: -1.3, y: 0.07, zoom: 13, paletteId: "night" },
      { id: "smoulder", name: "Smoulder", note: "Curled fragments drift away from a dark headland.", x: -0.75, y: 0.82, zoom: 13, paletteId: "ember" },
    ],
  },
  {
    slug: "magnet-2",
    name: "Magnet type 2",
    summary: "The Magnet's bigger relative, with a longer formula and stranger islands.",
    body: [
      "Type 2 comes from the same physics as the Magnet fractal: simplified models of how a material loses its magnetism when it is heated. The formula is longer, with cubes in place of squares.",
      "As in type 1, water is where the orbit runs away or settles on 1, and land is where it does neither. The main island has two halves and a chain of buds that reaches east.",
      "The pools are less regular than in type 1. Many are pinched or three-cornered, and small islands hide between them.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = \left( \frac{z_n^3 + 3 a z_n + ab}{3 z_n^2 + 3 b z_n + ab + 1} \right)^{2} \\ &a = c - 1, \quad b = c - 2, \quad z_0 = 0 \end{aligned}\;`,
    formulaNote: "Each pixel is a different c.",
    home: { x: 1.2, y: 0, width: 5, height: 3.9 },
    params: BASE_PARAMS,
    places: [
      { id: "north-pools", name: "Northern pools", note: "Rounded and pinched pools fill the shelf, with one small island among them.", x: 1.95, y: 0.95, zoom: 6.5 },
      { id: "split-isle", name: "Split island", note: "Rays of water cut into an island from a single point.", x: 1.2, y: 1.35, zoom: 8.7 },
      { id: "east-face", name: "Eastern face", note: "The last buds of the main island, facing the open water.", x: 2.15, y: 0, zoom: 7.4 },
      { id: "arches", name: "Arches", note: "Chains of tiny pools curve around the large ones.", x: 2.15, y: 0.3, zoom: 15, paletteId: "spectrum" },
      { id: "summit", name: "The summit", note: "The highest islands, with a spiral on their western side.", x: 0.35, y: 1.42, zoom: 10, paletteId: "night" },
      { id: "moon", name: "The moon", note: "One perfectly round pool on the eastern edge.", x: 2.2, y: 0.65, zoom: 10, paletteId: "twilight" },
    ],
  },
  {
    slug: "sine-julia",
    name: "Sine Julia sets",
    summary: "Swap the square for a wave, and the pattern repeats for ever.",
    body: [
      "A Julia set repeats z² + c. This one repeats c sin z instead. The constant c is fixed for the whole picture, and each pixel is a different starting value.",
      "A sine wave repeats, so the picture does too: move sideways by 2π and you are back where you began. Upwards and downwards the sine grows extremely fast, and that is where points escape.",
      "Robert Devaney was among the first to study formulas like this one systematically. Move the constant in the explorer to turn spirals into solid shapes and back.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = c \sin z_n \\ &z_0 = \text{pixel} \end{aligned}`,
    formulaNote: "The first view uses c = 1 + 0.3i.",
    home: { x: 0, y: 0, width: 9, height: 6.6 },
    params: { ...BASE_PARAMS, juliaRe: 1, juliaIm: 0.3 },
    constant: "c",
    reach: 12,
    places: [
      { id: "whirlpool", name: "Whirlpool", note: "With c = 1 + 0.1i, the orbit creeps outwards so slowly that it leaves hundreds of rings.", x: 0, y: 0, zoom: 4.5, params: { juliaRe: 1, juliaIm: 0.1 } },
      { id: "spray", name: "Spray", note: "Small spirals thrown off beside a calm patch of water.", x: 1.57, y: 1.2, zoom: 5.6, params: { juliaRe: 1, juliaIm: 0.3 } },
      { id: "ice-shelf", name: "Ice shelf", note: "With c = 0.8 + 0.6i, a band of land runs sideways without end.", x: 0, y: 0, zoom: 1, params: { juliaRe: 0.8, juliaIm: 0.6 } },
      { id: "beads", name: "Beads", note: "With c = 1.6 + 0.1i, dark lozenges sit in a row, each with its own spire.", x: 0, y: 0, zoom: 1, params: { juliaRe: 1.6, juliaIm: 0.1 }, paletteId: "night" },
      { id: "rose", name: "The rose", note: "The spiral at the centre of the first view.", x: 0, y: 0, zoom: 3, params: { juliaRe: 1, juliaIm: 0.3 }, paletteId: "twilight" },
      { id: "dragons", name: "Dragons", note: "With c = −1.2 + 0.4i, curling shapes link up in a chain.", x: 0, y: 0, zoom: 1, params: { juliaRe: -1.2, juliaIm: 0.4 }, paletteId: "ember" },
    ],
  },
  {
    slug: "collatz",
    name: "Collatz",
    summary: "A famous unsolved puzzle about whole numbers, spread over the plane.",
    body: [
      "Take a whole number. If it is even, halve it. If it is odd, triple it and add 1. Repeat. Every number anyone has tried ends up at 1, but nobody has proved that all of them do. The puzzle is named after Lothar Collatz, who posed it in 1937.",
      "One smooth formula follows the same rule on whole numbers, and also works for every number in between and every complex number. Repeating it gives this picture.",
      "Land is where the values stay small. Whole numbers sit along the middle, and spikes of water rise between them. Simon Letherman, Dierk Schleicher and Reg Wood studied extensions like this in 1999.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = \tfrac{1}{4} ( 2 + 7 z_n - w_n ) \\ &w_n = (2 + 5 z_n) \cos \pi z_n \end{aligned}`,
    formulaNote: "At whole numbers this gives exactly half of z, or 3z + 1.",
    home: { x: 0, y: 0, width: 6, height: 4.4 },
    params: BASE_PARAMS,
    reach: 12,
    places: [
      { id: "heartland", name: "Heartland", note: "The largest island, around zero, with a scalloped shore.", x: 0, y: 0, zoom: 3.3 },
      { id: "minus-two", name: "Near minus two", note: "Islands of every size gather around −2, which belongs to a loop of its own.", x: -1.8, y: 0, zoom: 7.5 },
      { id: "plus-two", name: "Near two", note: "The island at 2, part of the loop 4, 2, 1.", x: 2.35, y: 0, zoom: 6 },
      { id: "west-shore", name: "West shore", note: "The scalloped edge of the largest island, with specks lined up beyond it.", x: -0.5, y: 0, zoom: 12, paletteId: "night" },
      { id: "four-leaf", name: "Four leaves", note: "The island at 2 up close, with smaller islands along eight arms.", x: 2.02, y: 0, zoom: 24, paletteId: "spectrum" },
      { id: "sparks", name: "Threads", note: "Tiny islands repeat along lines that cross the axis.", x: -1.8, y: 0, zoom: 43, paletteId: "ember" },
    ],
  },
  {
    slug: "power-tower",
    name: "Power tower",
    summary: "Raise a number to its own power, again and again.",
    body: [
      "Take a number c. Work out c to the power c, then c to the power of that, and keep going. The result is a tower of powers, and each pixel here is a different c.",
      "For ordinary numbers between about 0.066 and 1.445 the tower settles on one value, a result that goes back to Leonhard Euler. For complex numbers it can settle, circle round a loop, or grow beyond all bounds.",
      "Land is where the tower stays bounded. Water is where it blows up, in feathered fans that split again and again. The growth is so violent that the water has only a few shades.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = c^{\,z_n} \\ &z_0 = 1 \end{aligned}`,
    formulaNote: "Each pixel is a different c. The power uses the main value of the logarithm of c.",
    home: { x: 0, y: 0, width: 9, height: 6.6 },
    params: BASE_PARAMS,
    reach: 12,
    places: [
      { id: "east-fan", name: "East fan", note: "Fingers of water spread from a point on the real axis, near the end of the settled stretch.", x: 2.7, y: 0, zoom: 4.1 },
      { id: "west-land", name: "Western land", note: "Branching inlets on the far side of zero.", x: -1.9, y: 0, zoom: 4.5 },
      { id: "palm", name: "The palm", note: "Two fans back to back, just left of zero.", x: -0.9, y: 0, zoom: 10 },
      { id: "heart", name: "The heart", note: "A heart-shaped pool on the negative axis.", x: -2.36, y: 0, zoom: 50 },
      { id: "masks", name: "Masks", note: "Fans face each other across dark gaps.", x: -2.35, y: 0, zoom: 13, paletteId: "night" },
      { id: "feathers", name: "Feathers", note: "A long plume above the eastern fan, splitting at every scale.", x: 2.1, y: 2.75, zoom: 5.6, paletteId: "twilight" },
    ],
  },
  {
    slug: "biomorph",
    name: "Biomorphs",
    summary: "Julia sets with a twist, which look like creatures under a microscope.",
    body: [
      "Clifford Pickover described these in 1986, and is said to have found them through a mistake in his program. They repeat an ordinary Julia set formula, but the test at the end is unusual.",
      "When z finally runs away, the test looks at its two parts separately. If either is still small, the point belongs to the creature. That adds spines, hairs and cell-like bodies to the plain Julia set.",
      "Each choice of power and constant gives a new species. A power of 3 tends to give three-sided bodies, and higher powers give more arms.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^{\,d} + c \\ &\lvert \operatorname{Re} z \rvert < 10 \;\text{ or }\; \lvert \operatorname{Im} z \rvert < 10 \end{aligned}`,
    formulaNote: "The second line is the test, made once z has gone further than 10 from the centre.",
    home: { x: 0, y: 0, width: 3.2, height: 2.7 },
    params: { ...BASE_PARAMS, juliaRe: 0.5, juliaIm: 0 },
    power: { label: "Power d", min: 3, max: 8 },
    constant: "c",
    places: [
      { id: "starfish", name: "Starfish", note: "Five arms and a ring of hairs, from a power of 5.", x: 0, y: 0, zoom: 1.2, params: { juliaRe: 0.1, juliaIm: 0.7, power: 5 } },
      { id: "amoeba", name: "Amoeba", note: "Four ragged arms around a small star, from a power of 4.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.78, juliaIm: 0.2, power: 4 } },
      { id: "rosette", name: "Rosette", note: "Six buds with curled plumes, from a power of 6.", x: 0, y: 0, zoom: 1.2, params: { juliaRe: 0.78, juliaIm: -0.05, power: 6 } },
      { id: "trilobite", name: "Trilobite", note: "A shelled, three-cornered body with a fringe.", x: 0, y: 0, zoom: 1, params: { juliaRe: 0, juliaIm: 1.05, power: 3 }, paletteId: "night" },
      { id: "cell", name: "Inside a cell", note: "The centre of the starfish, crowded with smaller stars.", x: 0, y: 0, zoom: 3.3, params: { juliaRe: 0.1, juliaIm: 0.7, power: 5 }, paletteId: "twilight" },
      { id: "fronds", name: "Fronds", note: "Leaves unfurl beside a coiled shoot.", x: 0.35, y: 0.55, zoom: 4.5, params: { juliaRe: 0.5, juliaIm: 0, power: 3 }, paletteId: "ember" },
    ],
  },
  {
    slug: "mcmullen",
    name: "McMullen sets",
    summary: "Rings, holes and necklaces from adding one fraction to a power.",
    body: [
      "Take the power rule of a Julia set, but add a constant divided by that power instead of a plain constant. Near zero the fraction becomes huge, so points in the middle are thrown outwards and make a hole.",
      "Every point that later lands in the hole makes another hole, so the picture fills with them. Depending on the constant λ, you get nested rings, a sieve of round holes, or scattered dust.",
      "Curtis McMullen showed in 1988 that formulas of this kind can give a Julia set made of endless separate rings, one inside another.",
    ],
    formula: String.raw`\begin{aligned} &z_{n+1} = z_n^{\,d} + \frac{\lambda}{z_n^{\,d}} \\ &z_0 = \text{pixel} \end{aligned}`,
    formulaNote: "The first view uses d = 3 and λ = −0.05.",
    home: { x: 0, y: 0, width: 2.8, height: 2.4 },
    params: { ...BASE_PARAMS, juliaRe: -0.05, juliaIm: 0 },
    power: { label: "Power d", min: 2, max: 8 },
    constant: "λ",
    places: [
      { id: "sieve", name: "The sieve", note: "With a power of 2 and λ = −0.0625, round holes of every size and no land at all.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.0625, juliaIm: 0, power: 2 } },
      { id: "coins", name: "Coins", note: "With λ = 0.13, round islands sit between the holes.", x: 0, y: 0, zoom: 1, params: { juliaRe: 0.13, juliaIm: 0, power: 3 } },
      { id: "spindles", name: "Spindles", note: "Pointed islands in the first view, laid end to end.", x: 0.6, y: 0.45, zoom: 5.3, params: { juliaRe: -0.05, juliaIm: 0, power: 3 } },
      { id: "dust-rings", name: "Dust rings", note: "With λ = −0.25 + 0.1i, the shape breaks into rings of rings.", x: 0, y: 0, zoom: 1, params: { juliaRe: -0.25, juliaIm: 0.1, power: 3 }, paletteId: "night" },
      { id: "bat", name: "The bat", note: "One ragged island hemmed in by holes, for λ = 0.14 + 0.04i.", x: 0.7, y: 0, zoom: 4.6, params: { juliaRe: 0.14, juliaIm: 0.04, power: 3 }, paletteId: "ember" },
      { id: "orbits", name: "Nested rings", note: "With λ = 0.01, the separate rings that McMullen described.", x: 0, y: 0, zoom: 1, params: { juliaRe: 0.01, juliaIm: 0, power: 3 }, paletteId: "twilight" },
    ],
  },
  {
    slug: "apollonian-gasket",
    name: "Apollonian gasket",
    summary: "Circles packed inside a circle, with a smaller one in every gap.",
    body: [
      "Put three equal circles inside a larger one so that they all touch. Each gap that is left has three curved sides, and exactly one circle fits in it touching all three. Add it, and there are three smaller gaps. Repeat for ever.",
      "The shape is named after Apollonius of Perga, who studied touching circles more than 2,000 years ago. What is left when every circle has been removed is a fine net with no area, and a fractal dimension of about 1.3057.",
      "In the explorer you can put up to eight circles in the ring. The gaps are then filled by turning the whole picture inside out into each of them.",
    ],
    formula: String.raw`\begin{aligned} &(k_1 + k_2 + k_3 + k_4)^2 \\ &\quad = 2\,(k_1^2 + k_2^2 + k_3^2 + k_4^2) \end{aligned}`,
    formulaNote: "Each k is 1 divided by the radius of one of four touching circles, and is negative for the outer circle.",
    home: { x: 0, y: 0, width: 2.5, height: 2.3 },
    params: BASE_PARAMS,
    power: { label: "Circles in the ring", min: 3, max: 8 },
    levels: { start: 60, perDoubling: 8, max: 400 },
    places: [
      { id: "centre", name: "The centre", note: "The small circle between the first three, and the gaps around it.", x: 0, y: 0, zoom: 8.5 },
      { id: "south-gap", name: "South gap", note: "The largest gap at the bottom, filled again and again.", x: 0, y: -0.72, zoom: 4.4 },
      { id: "four", name: "Four in the ring", note: "Four equal circles, with a smaller one in the middle.", x: 0, y: 0, zoom: 1.2, params: { power: 4 } },
      { id: "eight", name: "Eight in the ring", note: "Eight equal circles around one that is larger than any of them.", x: 0, y: 0, zoom: 1.2, params: { power: 8 }, paletteId: "spectrum" },
      { id: "bubbles", name: "Bubbles", note: "Circles crowd into the corners, for four in the ring.", x: 0.62, y: 0.35, zoom: 5.1, params: { power: 4 }, paletteId: "twilight" },
      { id: "five", name: "Five in the ring", note: "Five equal circles, glowing where the gaps are finest.", x: 0, y: 0, zoom: 1.2, params: { power: 5 }, paletteId: "ember" },
    ],
  },
  {
    slug: "sierpinski-carpet",
    name: "Sierpinski carpet",
    summary: "Cut the middle out of a square, then out of every square that is left.",
    body: [
      "Divide a square into nine equal squares and remove the middle one. Do the same to each of the eight that remain, and keep going. What survives is the carpet.",
      "Each round leaves eight ninths of the area, so in the end none is left, yet the carpet still holds together in one piece. Its fractal dimension is about 1.89.",
      "Wacław Sierpiński described it in 1916. Here the holes are water and the carpet is land, drawn down to the smallest holes that your screen can show.",
    ],
    formula: String.raw`\dim = \frac{\log 8}{\log 3} \approx 1.8928`,
    formulaNote: "Eight copies, each a third of the size, make up the whole.",
    home: { x: 0, y: 0, width: 2.3, height: 2.2 },
    params: BASE_PARAMS,
    levels: { start: 6, perDoubling: 0.63, max: 40 },
    places: [
      { id: "corner", name: "Top corner", note: "One corner square is a smaller copy of the whole carpet.", x: 0.667, y: 0.667, zoom: 4.2 },
      { id: "small-corner", name: "Smaller corner", note: "The corner of that corner, and it is the same again.", x: 0.889, y: 0.889, zoom: 12 },
      { id: "window", name: "Window sill", note: "The edge of the largest hole, lined with smaller ones.", x: 0.33, y: 0.33, zoom: 5.9, paletteId: "night" },
      { id: "quilt", name: "Quilt", note: "The square to the right of the largest hole.", x: 0.667, y: 0, zoom: 3.3, paletteId: "twilight" },
      { id: "frame", name: "Frame", note: "A corner of the largest hole, close enough to fill the view.", x: -0.3, y: 0.3, zoom: 24, paletteId: "spectrum" },
      { id: "lights", name: "City lights", note: "Far down in the bottom left corner, the pattern has not changed.", x: -0.963, y: -0.963, zoom: 37, paletteId: "ember" },
    ],
  },
  {
    slug: "koch-snowflake",
    name: "Koch snowflake",
    summary: "A triangle with a bump on every side, and a bump on every side of those.",
    body: [
      "Start with a triangle. Replace the middle third of each side with two sides of a smaller triangle that points outwards. Do the same to every new side, for ever.",
      "Each round makes the coast a third longer, so the finished snowflake has an endless shoreline. Yet its area is only eight fifths of the first triangle's.",
      "Helge von Koch described the curve in 1904, long before the word fractal. It is the purest coastline on this site: the water lines trace points where the shore is three times nearer each time.",
    ],
    formula: String.raw`A = 1 + \frac{1}{3} \sum_{k=0}^{\infty} \left( \frac{4}{9} \right)^{k} = \frac{8}{5}`,
    formulaNote: "A is the area, if the first triangle counts as 1. The shoreline grows by a factor of 4/3 each round, so it has no limit.",
    home: { x: 0, y: 0, width: 2.8, height: 2.5 },
    params: BASE_PARAMS,
    levels: { start: 9, perDoubling: 0.63, max: 45 },
    places: [
      { id: "peak", name: "North peak", note: "The top point, with a smaller snowflake shape on each shoulder.", x: 0, y: 0.95, zoom: 7.4 },
      { id: "shoulder", name: "North-west shoulder", note: "The coast steps down from the peak in ever smaller bumps.", x: -0.29, y: 0.83, zoom: 13 },
      { id: "inlet", name: "East inlet", note: "The deepest point of a bay, up close.", x: 0.577, y: 0, zoom: 83 },
      { id: "headland", name: "Headland", note: "One of the six main points, seen from the side.", x: 0.866, y: 0.5, zoom: 9.5, paletteId: "night" },
      { id: "bay", name: "East bay", note: "A bay between two points, lined with bumps on both sides.", x: 0.62, y: 0, zoom: 8.3, paletteId: "spectrum" },
      { id: "tip", name: "The very tip", note: "The peak again, about 15 times closer, with nothing lost.", x: 0, y: 0.99, zoom: 110, paletteId: "ember" },
    ],
  },
];

/** "Celtic" alone could be anything, so titles say "Celtic fractal". */
export function fullName({ name }: Pick<FractalInfo, "name">): string {
  return /\b(sets?|fractal|gasket|carpet|snowflake|biomorphs)$/i.test(name) ? name : `${name} fractal`;
}

export function findFractal(slug: string | null): FractalInfo | undefined {
  return FRACTALS.find((fractal) => fractal.slug === slug);
}
