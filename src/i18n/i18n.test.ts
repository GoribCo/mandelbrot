import { describe, expect, it } from "vitest";
import { FRACTALS } from "../config/fractals.ts";
import { TOURS, TOUR_IDS, tourView } from "../config/tours.ts";
import { MOMENTS } from "../config/history.ts";
import { pictureNamed } from "../lib/pictures.ts";
import { TEXTS } from "../generated/texts.ts";
import { UI, fractalsIn } from "./index.ts";
import { LANGUAGES, OTHER_LANGS, languageInfo, localPath, splitPath } from "./languages.ts";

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

  it("has the numbers of every fractal, and all of its texts", () => {
    fractalsIn(lang).forEach((local, i) => {
      const { slug, places } = FRACTALS[i];
      expect(local.slug).toBe(slug);
      expect(local.places.map(({ x, y, zoom }) => [x, y, zoom])).toEqual(places.map(({ x, y, zoom }) => [x, y, zoom]));
      for (const text of [local.name, local.full, local.summary, local.formulaNote, ...local.body, ...local.places.flatMap(({ name, note }) => [name, note])]) {
        expect(text?.trim(), slug).toBeTruthy();
      }
    });
  });

  const { script } = languageInfo(lang);
  if (script !== "Latin") {
    it("is written in its own script", () => {
      const letters = new RegExp(`\\p{Script=${script}}`, "u");
      const others = LANGUAGES.map((language) => language.script).filter((other) => other !== "Latin" && other !== script);
      const english = new Map(texts(TEXTS.en));
      for (const [path, value] of texts(TEXTS[lang])) {
        // Names such as a year, or only gaps to fill in, have no letters of their own. A text not translated yet is still in English.
        const words = value.replace(/\{\w+\}/g, "");
        if (/\p{L}{2}/u.test(words) && value !== english.get(path)) expect(value, path).toMatch(letters);
        for (const other of others) expect(value, path).not.toMatch(new RegExp(`\\p{Script=${other}}`, "u"));
      }
    });
  }
});

it("has a picture for the moments of the history", () => {
  for (const moment of MOMENTS) if ("picture" in moment) expect(pictureNamed(moment.picture).name).toBe(moment.picture);
});

it("has words for every stop of every tour", () => {
  for (const { code } of LANGUAGES) {
    for (const id of TOUR_IDS) {
      expect(UI[code].tours[id].stops).toHaveLength(TOURS[id].length);
      TOURS[id].forEach((_, stop) => expect(tourView(id, stop, "chart").zoom).toBeGreaterThan(0));
    }
  }
});
