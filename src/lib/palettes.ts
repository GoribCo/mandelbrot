/** Turns escape values into pixels. No React, no DOM. */
import { INSIDE } from "./formulas.ts";

type Rgb = readonly [number, number, number];

export interface Palette {
  id: string;
  name: string;
  /** Colours of a repeating cycle, from quick escapes to slow ones. */
  stops: readonly string[];
  inside: string;
  /** Contour lines, or null for none. */
  contour: string | null;
  /** Spends the whole first cycle on the way in to the coast, for a dark sea and a single glow. */
  glow?: boolean;
  /** One colour for each Newton root. */
  roots: readonly string[];
  /** How far the colours have moved towards the coast, in cycles from 0 to 1. */
  shift?: number;
}

export const PALETTES: readonly Palette[] = [
  {
    id: "chart",
    name: "Chart",
    stops: ["#f7fbfa", "#dff0f1", "#b5dbe5", "#7fbdd2", "#4796b3", "#7fbdd2", "#c5e3ea"],
    inside: "#f2d68a",
    contour: "#1d5a73",
    roots: ["#f2d68a", "#8cc6d8", "#dba3c4", "#a9cfa0", "#eab08a", "#b3b4dd", "#d9d4a0", "#93cdbd"],
  },
  {
    id: "night",
    name: "Night watch",
    stops: ["#0d1b33", "#17335a", "#2a5f8c", "#62a5b8", "#d7ead9", "#7d9fc0", "#2c3f74"],
    inside: "#05080f",
    contour: null,
    roots: ["#2a5f8c", "#7a4a86", "#3f8a80", "#a8763f", "#50609f", "#8c4657", "#5e8648", "#3b7ba6"],
  },
  {
    id: "ember",
    name: "Ember",
    stops: ["#1f0a1c", "#5b1230", "#ab2b2a", "#e8752a", "#fcd27a", "#fff6da", "#c98a5e", "#5f2a3f"],
    inside: "#140610",
    contour: null,
    roots: ["#ab2b2a", "#e8a03a", "#6d2350", "#d9683f", "#8d3b2c", "#c9476a", "#f0c878", "#7a3a62"],
  },
  {
    id: "spectrum",
    name: "Spectrum",
    stops: ["#23378f", "#2387c4", "#4cc3a5", "#d6df5e", "#f3a03f", "#d8466a", "#7b3aa3"],
    inside: "#0b0a1e",
    contour: null,
    roots: ["#d8466a", "#2387c4", "#e8b93f", "#4cb78f", "#7b3aa3", "#f0833f", "#23378f", "#9cc750"],
  },
  {
    id: "twilight",
    name: "Twilight",
    stops: ["#2f1436", "#491564", "#5c3299", "#6276ba", "#93b3c6", "#e2d9e2", "#cba48c", "#b55d53", "#8d2b50", "#531746"],
    inside: "#000000",
    contour: null,
    glow: true,
    roots: ["#5c3299", "#6f93c0", "#b55d53", "#cba48c", "#8d2b50", "#7d6bb8", "#a9bccb", "#c98a94"],
  },
  {
    id: "graphite",
    name: "Graphite",
    stops: ["#ffffff", "#d4d4d4", "#8c8c8c", "#3d3d3d", "#8c8c8c", "#d4d4d4"],
    inside: "#000000",
    contour: null,
    roots: ["#f0f0f0", "#a6a6a6", "#636363", "#d0d0d0", "#858585", "#474747", "#bcbcbc", "#747474"],
  },
];

export const DEFAULT_PALETTE = PALETTES[0];

/** People's own colours have an id that spells them out, so links carry them: my-<colours>-<land>. */
const OWN_ID = /^my(-[0-9a-f]{6}){3,9}$/;
export const MIN_STOPS = 2;
export const MAX_STOPS = 8;

export function isOwnPalette(id: string): boolean {
  return OWN_ID.test(id);
}

export function ownPaletteId(stops: readonly string[], inside: string): string {
  return ["my", ...stops, inside].map((part) => part.replace("#", "").toLowerCase()).join("-");
}

/** Colours held in the middle of moving have the distance in their id, in thousandths of a cycle: ember.250 */
const MOVED_ID = /^(.+)\.(\d{1,3})$/;

/** The id without any distance moved. */
export function stillPaletteId(id: string): string {
  return id.match(MOVED_ID)?.[1] ?? id;
}

export function movedPaletteId(id: string, shift: number): string {
  const thousandths = Math.round((shift - Math.floor(shift)) * 1000) % 1000;
  return thousandths ? `${stillPaletteId(id)}.${thousandths}` : stillPaletteId(id);
}

export function findPalette(id: string | null): Palette {
  const moved = id?.match(MOVED_ID);
  if (moved) {
    const still = findPalette(moved[1]);
    const shift = Number(moved[2]) / 1000;
    return still.id === moved[1] && shift ? { ...still, id: movedPaletteId(still.id, shift), shift } : still;
  }
  if (id && isOwnPalette(id)) {
    const colours = id.split("-").slice(1).map((hex) => `#${hex}`);
    const stops = colours.slice(0, -1);
    return { id, name: "Your own", stops, inside: colours[colours.length - 1], contour: null, roots: stops };
  }
  return PALETTES.find((palette) => palette.id === id) ?? DEFAULT_PALETTE;
}

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

const TABLE_SIZE = 1024;
const tables = new Map<string, Uint8Array>();

/** A cycle that goes evenly from colour to colour and back to the first. */
function colourTable(colours: readonly string[]): Uint8Array {
  const key = colours.join();
  const cached = tables.get(key);
  if (cached) return cached;
  const stops = colours.map(hexToRgb);
  const table = new Uint8Array(TABLE_SIZE * 3);
  for (let i = 0; i < TABLE_SIZE; i++) {
    const position = (i / TABLE_SIZE) * stops.length;
    const index = Math.floor(position);
    const from = stops[index];
    const to = stops[(index + 1) % stops.length];
    for (let channel = 0; channel < 3; channel++) {
      table[i * 3 + channel] = from[channel] + (to[channel] - from[channel]) * (position - index);
    }
  }
  // Choosing a colour by dragging passes through hundreds of them.
  if (tables.size > 50) tables.clear();
  tables.set(key, table);
  return table;
}

/** Colour cycles per square root of the escape value. */
const CYCLES = 0.13;

/** How many colour cycles an escape value is from the start. */
function cyclesAt(value: number, glow: boolean): number {
  if (!glow) return Math.sqrt(value) * CYCLES;
  // Even steps for each doubling, up to 100. Past that this would leave deep zooms
  // almost one colour, so carry on at the usual pace.
  const near = Math.max(0, 0.15 * Math.log2(Math.max(1, Math.min(100, value))) - 0.17);
  return near + Math.max(0, Math.sqrt(value) - 10) * CYCLES;
}

/** Where in a table a number of cycles falls. */
const tableIndex = (cycles: number) => Math.floor((cycles - Math.floor(cycles)) * TABLE_SIZE);

/** Steepness of every slope in relief. Only the direction of a slope counts, so that all zooms look alike. */
const TILT = 0.55;
/** The light comes from the upper left, as is usual on maps. */
const LIGHT = 0.5;
const LIGHT_UP = Math.SQRT1_2;

/** How bright a slope is next to flat ground, from its rise to the right and downwards. */
function lightOn(right: number, down: number): number {
  const rise = Math.sqrt(right * right + down * down);
  if (!(rise > 0)) return 1;
  const light = ((TILT * LIGHT * (right + down)) / rise + LIGHT_UP) / Math.sqrt(1 + TILT * TILT) / LIGHT_UP;
  // Where neighbours have little to do with each other, there is no slope to speak of.
  return 1 + (light - 1) / (1 + rise * rise);
}

/**
 * Colours rows of `values` into `out` (RGBA). `values` and `roots` hold exactly
 * `width` × `rows` entries. In relief, higher values are higher ground, lit from the side.
 * Contour lines are `reach` entries wide.
 */
export function colourise(
  values: Float32Array,
  roots: Uint8Array,
  width: number,
  palette: Palette,
  isNewton: boolean,
  out: Uint8ClampedArray | Uint8Array,
  relief = false,
  reach = 1,
): void {
  const table = colourTable(palette.stops);
  const inside = hexToRgb(palette.inside);
  const shift = palette.shift ?? 0;
  const rootColours = palette.roots.map((colour, root): Rgb => {
    if (!shift) return hexToRgb(colour);
    const at = tableIndex(root / palette.roots.length - shift) * 3;
    const cycle = colourTable(palette.roots);
    return [cycle[at], cycle[at + 1], cycle[at + 2]];
  });
  const glow = palette.glow ?? false;
  const contour = palette.contour ? hexToRgb(palette.contour) : null;
  /** Finer than the lines, for crisp slopes, but not by so much that the values' rounding shows. */
  const near = Math.max(1, Math.round(reach / 3));

  for (let i = 0, o = 0; i < values.length; i++, o += 4) {
    const value = values[i];
    let r: number;
    let g: number;
    let b: number;
    if (value === INSIDE) {
      [r, g, b] = inside;
    } else {
      if (isNewton) {
        const base = rootColours[roots[i] % rootColours.length];
        // Slow points are darker.
        const light = 0.4 + 0.6 / (1 + Math.max(0, value - 6) * 0.08);
        r = base[0] * light;
        g = base[1] * light;
        b = base[2] * light;
      } else {
        const index = tableIndex(cyclesAt(value, glow) - shift) * 3;
        r = table[index];
        g = table[index + 1];
        b = table[index + 2];
      }
      if (contour) {
        const right = (i % width) + reach < width ? values[i + reach] : value;
        const below = i + reach * width < values.length ? values[i + reach * width] : value;
        const step = Math.floor(value);
        const crosses =
          (right !== INSIDE && Math.floor(right) !== step) ||
          (below !== INSIDE && Math.floor(below) !== step);
        if (crosses) {
          // Fade the lines out where they would crowd into solid ink.
          const slope = Math.abs(right - value) + Math.abs(below - value);
          const strength = 0.85 * Math.max(0, 1 - slope / 0.3);
          r += (contour[0] - r) * strength;
          g += (contour[1] - g) * strength;
          b += (contour[2] - b) * strength;
        }
      }
      if (relief) {
        /** The rise towards one neighbour, or from the opposite one if that is missing or on land. */
        const slope = (hasNext: boolean, next: number, hasLast: boolean, last: number) =>
          hasNext && values[next] !== INSIDE ? values[next] - value
            : hasLast && values[last] !== INSIDE ? value - values[last] : 0;
        const column = i % width;
        const light = lightOn(
          slope(column + near < width, i + near, column >= near, i - near),
          slope(i + near * width < values.length, i + near * width, i >= near * width, i - near * width),
        );
        if (light < 1) {
          r *= light;
          g *= light;
          b *= light;
        } else {
          const glare = Math.min(1, (light - 1) * 1.4);
          r += (255 - r) * glare;
          g += (255 - g) * glare;
          b += (255 - b) * glare;
        }
      }
    }
    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = b;
    out[o + 3] = 255;
  }
}

/**
 * A picture taken apart, so that its colours can move without working out every pixel anew.
 * What does not move, such as contour lines and the light of the relief, lies over it as a veil.
 */
export interface Flow {
  /** Each pixel's place in the colour cycle. */
  places: Uint16Array;
  /** RGBA, or null if the picture has none. */
  veil: Uint8ClampedArray<ArrayBuffer> | null;
}

/** The place in the cycle that stands for land. */
const LAND = TABLE_SIZE;

export function prepareFlow(values: Float32Array, roots: Uint8Array, width: number, palette: Palette, isNewton: boolean, relief: boolean): Flow {
  const glow = palette.glow ?? false;
  const places = new Uint16Array(values.length);
  for (let i = 0; i < values.length; i++) {
    places[i] = values[i] === INSIDE ? LAND
      : tableIndex(isNewton ? (roots[i] % palette.roots.length) / palette.roots.length : cyclesAt(values[i], glow));
  }
  if (!palette.contour && !relief && !isNewton) return { places, veil: null };
  // Everything but the moving colours turns a colour c into k·c + v. Black gives v, and white gives k.
  const plain = (colour: string) => {
    const out = new Uint8ClampedArray(values.length * 4);
    colourise(values, roots, width, { ...palette, stops: [colour], inside: colour, roots: [colour], shift: 0 }, isNewton, out, relief);
    return out;
  };
  const veil = plain("#000000");
  const white = plain("#ffffff");
  for (let i = 0; i < veil.length; i += 4) {
    const cover = 255 - (white[i] - veil[i]);
    const scale = cover > 0 ? 255 / cover : 0;
    veil[i] *= scale;
    veil[i + 1] *= scale;
    veil[i + 2] *= scale;
    veil[i + 3] = cover;
  }
  return { places, veil };
}

/** Fills `out`, one number for each pixel, with the colours moved by `shift` cycles. The veil goes over it. */
export function paintFlow(places: Uint16Array, palette: Palette, isNewton: boolean, shift: number, out: Uint32Array): void {
  const table = colourTable(isNewton ? palette.roots : palette.stops);
  const start = tableIndex(-shift);
  const colours = new Uint32Array(TABLE_SIZE + 1);
  // Red comes first in memory, which is the lowest byte on every device browsers run on.
  const pack = (r: number, g: number, b: number) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  for (let i = 0; i < TABLE_SIZE; i++) {
    const at = ((i + start) % TABLE_SIZE) * 3;
    colours[i] = pack(table[at], table[at + 1], table[at + 2]);
  }
  colours[LAND] = pack(...hexToRgb(palette.inside));
  for (let i = 0; i < places.length; i++) out[i] = colours[places[i]];
}
