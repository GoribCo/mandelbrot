/** The site's languages, from contents/site/data.yaml. Safe to import anywhere: it holds no page text. */
import { LANGUAGES as DATA } from "../generated/site.ts";

export type Lang = (typeof DATA)[number]["code"];

export interface Language {
  code: Lang;
  name: string;
  /** For the settings button of phones. */
  short: string;
  /** Language and country, for links shared on social networks. */
  og: string;
  /** Name of its writing system in Unicode. */
  script: string;
  /** How the explorer writes numbers, if not as usual in this language. */
  numbers?: string;
  /** The decimal sign on the worksheets, if not a point. */
  decimal?: string;
  /** Long words may be split at the end of a line. */
  hyphens?: boolean;
}

export const LANGUAGES: readonly Language[] = DATA;

/** English pages have no language in their address, so that links from before the others still work. */
export const OTHER_LANGS = LANGUAGES.map(({ code }) => code).filter((code) => code !== "en");

export function languageInfo(lang: Lang): Language & { numbers: string } {
  return { numbers: lang, ...LANGUAGES.find(({ code }) => code === lang)! };
}

/** Attributes for <html>. The styles go by the script and not by the language, so that a new language needs no new ones. */
export function htmlAttributes(lang: Lang) {
  const { script, hyphens } = languageInfo(lang);
  return { lang, "data-script": script, "data-hyphens": hyphens };
}

/** Address of a page in a language. `path` is the English one, starting with a slash. */
export function localPath(lang: Lang, path: string): string {
  return lang === "en" ? path : `/${lang}${path}`;
}

/** The opposite of `localPath`. */
export function splitPath(path: string): { lang: Lang; path: string } {
  const lang = OTHER_LANGS.find((code) => path === `/${code}` || path.startsWith(`/${code}/`));
  return lang ? { lang, path: path.slice(lang.length + 1) || "/" } : { lang: "en", path };
}
