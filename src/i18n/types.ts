import type { Question } from "../config/questions.ts";
import type { FractalKind } from "../lib/formulas.ts";
import type { en } from "./en.ts";

/** All interface text and page text, except what belongs to one fractal. */
export type Ui = typeof en;

/** One fractal's text in a language other than English. Its numbers stay in config/fractals.ts. */
export interface FractalText {
  name: string;
  /** The name with a word such as "fractal" or "set", if `name` alone is unclear. */
  full?: string;
  summary: string;
  body: readonly string[];
  note: string;
  /** Label of the `power` setting, for fractals that have one. */
  power?: string;
  /** Name and note of each place, by its id. */
  places: Readonly<Record<string, readonly [name: string, note: string]>>;
  /** Question and answer pairs. */
  questions: readonly (readonly [question: string, answer: string])[];
}

export type FractalTexts = Readonly<Record<FractalKind, FractalText>>;
export type { Question };
