/** The site's languages. Safe to import anywhere: it holds no page text. */
export const LANGUAGES = [
  { code: "en", name: "English", short: "EN", og: "en_US", numbers: "en" },
  // Coordinates and formulas use 0 to 9 everywhere, so the explorer's other numbers do too.
  { code: "bn", name: "বাংলা", short: "বাং", og: "bn_BD", numbers: "bn-u-nu-latn" },
  { code: "de", name: "Deutsch", short: "DE", og: "de_DE", numbers: "de" },
  { code: "hi", name: "हिन्दी", short: "हिं", og: "hi_IN", numbers: "hi-u-nu-latn" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];

/** English pages have no language in their address, so that links from before the others still work. */
export const OTHER_LANGS = LANGUAGES.map(({ code }) => code).filter((code) => code !== "en");

export function languageInfo(lang: Lang) {
  return LANGUAGES.find(({ code }) => code === lang)!;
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
