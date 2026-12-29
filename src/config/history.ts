/** The history page: everything that does not depend on the language. The words are in i18n/history.ts. */
export const HISTORY_PATH = "/history/";

export interface Moment {
  id: string;
  /** Name of a picture from lib/pictures.ts. */
  picture?: string;
}

/** In order of time. */
export const MOMENTS = [
  { id: "circles", picture: "apollonian-gasket" },
  { id: "corners" },
  { id: "roots", picture: "newton" },
  { id: "dust", picture: "sierpinski-carpet" },
  { id: "snowflake", picture: "koch-snowflake" },
  { id: "triangle", picture: "sierpinski-triangle" },
  { id: "julia", picture: "julia-rabbit" },
  { id: "coast", picture: "koch-snowflake-headland" },
  { id: "dragon", picture: "dragon-curve" },
  { id: "word" },
  { id: "set", picture: "mandelbrot" },
  { id: "joined", picture: "mandelbrot-west-outpost" },
  { id: "cover", picture: "mandelbrot-seahorse-valley" },
  { id: "fern", picture: "barnsley-fern" },
  { id: "rough", picture: "mandelbrot-great-wheel" },
  { id: "ship", picture: "burning-ship" },
  { id: "open", picture: "mandelbrot-spiral-island" },
] as const satisfies readonly Moment[];

export type MomentId = (typeof MOMENTS)[number]["id"];

/** Where the facts were checked. */
export const HISTORY_SOURCES: readonly (readonly [name: string, url: string])[] = [
  ["MacTutor: A history of fractal geometry", "https://mathshistory.st-andrews.ac.uk/HistTopics/fractals"],
  ["MacTutor: Gaston Julia", "https://mathshistory.st-andrews.ac.uk/Biographies/Julia/"],
  ["American Scientist: The princess and the philosopher", "https://www.americanscientist.org/node/5067"],
  ["Yale: Newton basins", "https://gauss.math.yale.edu/public_html/People/frame/Fractals/MandelSet/ComplexNewton/NewtonBasins/Basins3.html"],
  ["Julia: Mémoire sur l’itération des fonctions rationnelles, 1918", "https://www.numdam.org/item/JMPA_1918_8_1__47_0"],
  ["Mandelbrot: How long is the coast of Britain? 1967", "https://ui.adsabs.harvard.edu/abs/1967Sci...156..636M/abstract"],
  ["IBM: Fractal geometry", "https://www.ibm.com/history/fractal-geometry"],
  ["Wikipedia: Dragon curve", "https://en.wikipedia.org/wiki/Dragon_curve"],
  ["Mu-Ency: Brooks and Matelski", "https://mrob.com/pub/muency/brooksandmatelski.html"],
  ["Kahn: The Mandelbrot set is connected", "https://www.math.brown.edu/jk17/mconn.pdf"],
  ["Scientific American: Computer Recreations, August 1985", "https://www.scientificamerican.com/article/mandelbrot-set/"],
  ["Shishikura: The Hausdorff dimension of the boundary of the Mandelbrot set", "https://arxiv.org/abs/math/9201282"],
  ["MathWorld: Burning Ship fractal", "https://mathworld.wolfram.com/BurningShipFractal.html"],
  ["Dudko: On the MLC conjecture, 2025", "https://arxiv.org/abs/2512.24171"],
];
