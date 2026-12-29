/** Page text in every language, from contents/. Import it in server components only, or visitors download all of it. */
import { FAMILIES, FRACTALS, type FamilyId, type FractalInfo, type Place } from "../config/fractals.ts";
import { TEXTS } from "../generated/texts.ts";
import type { FractalKind } from "../fractals/index.ts";
import { LANGUAGES, languageInfo, type Lang } from "./languages.ts";
import type { FractalText, Question, Ui } from "./types.ts";

function each<T>(pick: (lang: Lang) => T): Record<Lang, T> {
  return Object.fromEntries(LANGUAGES.map(({ code }) => [code, pick(code)])) as Record<Lang, T>;
}

export const UI = each<Ui>((lang) => TEXTS[lang].ui);

export interface LocalFractal extends Omit<FractalInfo, "power" | "places"> {
  name: string;
  full: string;
  /** The English name, shown beside names written in another script. */
  english: string | null;
  summary: string;
  body: readonly string[];
  formulaNote: string;
  power?: FractalInfo["power"] & { label: string };
  places: readonly (Place & { name: string; note: string })[];
  questions: readonly Question[];
}

/** Puts values into a text's {gaps}. */
export function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (gap, key) => values[key] ?? gap);
}

const textOf = (lang: Lang, slug: FractalKind) => (TEXTS[lang].fractals as Partial<Record<FractalKind, FractalText>>)[slug]!;

function translate(fractal: FractalInfo, lang: Lang): LocalFractal {
  const { name, full = name, summary, body, note, power, places, questions } = textOf(lang, fractal.slug);
  const english = textOf("en", fractal.slug);
  const { tex } = UI[lang];
  return {
    ...fractal,
    name,
    full,
    english: languageInfo(lang).script === "Latin" ? null : (english.full ?? english.name),
    summary,
    body,
    formula: fractal.formula.replace(String.raw`\text{pixel}`, String.raw`\text{${tex.pixel}}`).replace(String.raw`\text{ or }`, String.raw`\text{ ${tex.or} }`),
    formulaNote: note,
    power: fractal.power && { ...fractal.power, label: power! },
    places: fractal.places.map((place) => ({ ...place, ...places[place.id] })),
    questions,
  };
}

const translated = new Map<Lang, readonly LocalFractal[]>();

export function fractalsIn(lang: Lang): readonly LocalFractal[] {
  const list = translated.get(lang) ?? FRACTALS.map((fractal) => translate(fractal, lang));
  translated.set(lang, list);
  return list;
}

export interface LocalFamily {
  id: FamilyId;
  name: string;
  note: string;
  fractals: readonly LocalFractal[];
}

export function familiesIn(lang: Lang): readonly LocalFamily[] {
  return FAMILIES.map((id) => ({ id, ...TEXTS[lang].families[id], fractals: fractalsIn(lang).filter(({ family }) => family === id) }));
}

export function fractalIn(lang: Lang, slug: string): LocalFractal | undefined {
  return fractalsIn(lang).find((fractal) => fractal.slug === slug);
}

/** What the explorer needs in the browser: its own text and the names, in one language. */
export function explorerText(lang: Lang) {
  const { controls, palettes, tours, search } = UI[lang];
  return {
    ...controls,
    palettes,
    tourTexts: tours,
    search: search.label,
    families: familiesIn(lang).map(({ name, fractals }) => ({ name, fractals: fractals.map(({ slug }) => slug) })),
    fractals: [
      ...fractalsIn(lang).map(({ slug, name, full, power, places }) => ({
        slug, name, full, power: power?.label, places: places.map((place) => place.name),
      })),
      // Last, so that the others stay in the order of config/fractals.ts.
      { slug: "own", name: controls.own.name, full: controls.own.full, places: [] },
    ] as readonly {
      slug: FractalKind; name: string; full: string; power?: string;
      /** Names of its places, in the order of config/fractals.ts. */
      places: readonly string[];
    }[],
  };
}
export type ExplorerText = ReturnType<typeof explorerText>;
