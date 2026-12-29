import type { TEXTS } from "../generated/texts.ts";

type Texts = (typeof TEXTS)["en"];

/** All interface text and page text, except what belongs to one fractal, worksheet or moment of the history. */
export type Ui = Omit<Texts["ui"], "palettes"> & { palettes: Record<string, string> };

/** One fractal's text. Its numbers are in config/fractals.ts. */
export interface FractalText {
  name: string;
  /** The name with a word such as "fractal" or "set", if `name` alone is unclear. */
  full?: string;
  /** One line for lists and page descriptions. */
  summary: string;
  /** Paragraphs for the fractal's own page. */
  body: readonly string[];
  note: string;
  /** Label of the `power` setting, for fractals that have one. */
  power?: string;
  places: Readonly<Record<string, { name: string; note: string }>>;
  questions: readonly Question[];
}

/** Each answer must make sense by itself, because search and AI tools quote it alone. */
export interface Question {
  question: string;
  answer: string;
}
