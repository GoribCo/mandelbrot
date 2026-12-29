import { describe, expect, it } from "vitest";
import { FRACTALS } from "../config/fractals.ts";
import { FRACTAL_QUESTIONS } from "../config/questions.ts";
import { TOURS, TOUR_IDS, tourView } from "../config/tours.ts";
import { SHEETS } from "../config/sheets.ts";
import { MOMENTS } from "../config/history.ts";
import { pictureNamed } from "../lib/pictures.ts";
import { HISTORY_TEXTS } from "./history.ts";
import { SHEET_TEXTS } from "./sheets.ts";
import { FRACTAL_TEXTS, UI, fractalsIn } from "./index.ts";
import { LANGUAGES, OTHER_LANGS, localPath, splitPath } from "./languages.ts";

/** Every text inside a value, with the path that leads to it. */
function texts(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as object).flatMap(([key, inner]) => texts(inner, `${path}.${key}`));
}
const gaps = (text: string) => (text.match(/\{\w+\}|\]\([^)]+\)|\$[^$]+\$/g) ?? []).sort();

describe("addresses", () => {
  it("adds and removes the language", () => {
    for (const { code } of LANGUAGES) {
      for (const path of ["/", "/explorer/", "/fractals/julia/"]) expect(splitPath(localPath(code, path))).toEqual({ lang: code, path });
    }
    expect(splitPath("/bnx/")).toEqual({ lang: "en", path: "/bnx/" });
  });
});

describe.each(OTHER_LANGS)("%s", (lang) => {
  it("has the same interface texts, gaps, links and formulas as English", () => {
    const own = new Map(texts(UI[lang]));
    for (const [path, english] of texts(UI.en)) {
      expect(own.get(path)?.trim(), path).toBeTruthy();
      expect(gaps(own.get(path)!), path).toEqual(gaps(english));
    }
    expect(own.size).toBe(texts(UI.en).length);
  });

  it.each(FRACTALS.map((fractal) => [fractal.slug, fractal] as const))("translates all of %s", (slug, fractal) => {
    const text = FRACTAL_TEXTS[lang][slug];
    expect(Object.keys(text.places)).toEqual(fractal.places.map(({ id }) => id));
    expect(text.body).toHaveLength(fractal.body.length);
    expect(text.questions).toHaveLength(FRACTAL_QUESTIONS[slug].length);
    expect(Boolean(text.power)).toBe(Boolean(fractal.power));
    for (const [path, value] of texts(text)) expect(value.trim(), path).toBeTruthy();
    // Shapes and numbers must not depend on the language.
    const local = fractalsIn(lang).find((other) => other.slug === slug)!;
    expect(local.places.map(({ x, y, zoom }) => [x, y, zoom])).toEqual(fractal.places.map(({ x, y, zoom }) => [x, y, zoom]));
  });

  if (lang === "bn" || lang === "hi") {
    it("is written in its own script", () => {
      const letters = lang === "bn" ? /[\u0980-\u09ff]/ : /[\u0900-\u097f]/;
      const wrong = lang === "bn" ? /[\u0900-\u0963\u0966-\u097f]/ : /[\u0980-\u09ff]/;
      for (const [path, value] of [...texts(UI[lang]), ...texts(FRACTAL_TEXTS[lang]), ...texts(SHEET_TEXTS[lang]), ...texts(HISTORY_TEXTS[lang])]) {
        if (![".fractal.placeAlt", ".place.title", ".classroom.sheetTitle"].includes(path) && !/^\.\w+\.0$/.test(path)) expect(value, path).toMatch(letters);
        expect(value, path).not.toMatch(wrong);
      }
    });
  }
});

it("tells every moment of the history, with the same links", () => {
  for (const moment of MOMENTS) {
    if ("picture" in moment) expect(pictureNamed(moment.picture).name).toBe(moment.picture);
    for (const { code } of LANGUAGES) {
      const [when, title, text] = HISTORY_TEXTS[code][moment.id];
      for (const part of [when, title, text]) expect(part.trim(), `${code} ${moment.id}`).toBeTruthy();
      expect(gaps(text), `${code} ${moment.id}`).toEqual(gaps(HISTORY_TEXTS.en[moment.id][2]));
    }
  }
});

it("has words for every stop of every tour", () => {
  for (const { code } of LANGUAGES) {
    for (const id of TOUR_IDS) {
      expect(UI[code].tours[id].stops).toHaveLength(TOURS[id].length);
      TOURS[id].forEach((_, stop) => expect(tourView(id, stop, "chart").zoom).toBeGreaterThan(0));
    }
  }
});

it("has the same tasks on every classroom sheet", () => {
  for (const { code } of LANGUAGES) {
    for (const { id, tasks } of SHEETS) {
      const text = SHEET_TEXTS[code][id];
      expect(text.tasks, `${code} ${id}`).toHaveLength(tasks.length);
      expect(text.table?.length, `${code} ${id}`).toBe(SHEET_TEXTS.en[id].table?.length);
      for (const [path, value] of texts(text)) expect(value.trim(), path).toBeTruthy();
    }
  }
});
