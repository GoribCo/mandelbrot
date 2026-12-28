/** Page text in every language. Import it in server components only, or visitors download all of it. */
import { FRACTALS, fullName, type FractalInfo } from "../config/fractals.ts";
import { FRACTAL_QUESTIONS, type Question } from "../config/questions.ts";
import type { FractalKind } from "../lib/formulas.ts";
import { bn } from "./bn.ts";
import { bnFractals } from "./bn-fractals.ts";
import { de } from "./de.ts";
import { deFractals } from "./de-fractals.ts";
import { en } from "./en.ts";
import { hi } from "./hi.ts";
import { hiFractals } from "./hi-fractals.ts";
import type { Lang } from "./languages.ts";
import type { FractalTexts, Ui } from "./types.ts";

export const UI: Record<Lang, Ui> = { en, bn, de, hi };
export const FRACTAL_TEXTS: Record<Exclude<Lang, "en">, FractalTexts> = { bn: bnFractals, de: deFractals, hi: hiFractals };

export interface LocalFractal extends FractalInfo {
  full: string;
  /** The English name, shown beside names written in another script. */
  english: string | null;
  questions: readonly Question[];
}

/** Puts values into a text's {gaps}. */
export function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (gap, key) => values[key] ?? gap);
}

function translate(fractal: FractalInfo, lang: Lang): LocalFractal {
  if (lang === "en") {
    return { ...fractal, full: fullName(fractal), english: null, questions: FRACTAL_QUESTIONS[fractal.slug] };
  }
  const text = FRACTAL_TEXTS[lang][fractal.slug];
  const { tex } = UI[lang];
  return {
    ...fractal,
    name: text.name,
    full: text.full ?? text.name,
    english: lang === "de" ? null : fullName(fractal),
    summary: text.summary,
    body: text.body,
    formula: fractal.formula.replace(String.raw`\text{pixel}`, String.raw`\text{${tex.pixel}}`).replace(String.raw`\text{ or }`, String.raw`\text{ ${tex.or} }`),
    formulaNote: text.note,
    power: fractal.power && { ...fractal.power, label: text.power ?? fractal.power.label },
    places: fractal.places.map((place) => ({ ...place, name: text.places[place.id][0], note: text.places[place.id][1] })),
    questions: text.questions.map(([question, answer]) => ({ question, answer })),
  };
}

const translated = new Map<Lang, readonly LocalFractal[]>();

export function fractalsIn(lang: Lang): readonly LocalFractal[] {
  const list = translated.get(lang) ?? FRACTALS.map((fractal) => translate(fractal, lang));
  translated.set(lang, list);
  return list;
}

export function fractalIn(lang: Lang, slug: string): LocalFractal | undefined {
  return fractalsIn(lang).find((fractal) => fractal.slug === slug);
}

/** What the explorer needs in the browser: its own text and the names, in one language. */
export function explorerText(lang: Lang) {
  const { controls, palettes, tours } = UI[lang];
  return {
    ...controls,
    palettes,
    tourTexts: tours,
    fractals: fractalsIn(lang).map(({ slug, name, full, power, places }) => ({
      slug, name, full, power: power?.label, places: places.map((place) => place.name),
    })) as readonly {
      slug: FractalKind; name: string; full: string; power?: string;
      /** Names of its places, in the order of config/fractals.ts. */
      places: readonly string[];
    }[],
  };
}
export type ExplorerText = ReturnType<typeof explorerText>;
