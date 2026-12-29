import { Alegreya_Sans, Anek_Bangla, Anek_Devanagari } from "next/font/google";
import { languageInfo, type Lang } from "@/i18n/languages";

const latin = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-latin",
});
// One family in two scripts. Not preloaded, or every page would fetch both.
const bangla = Anek_Bangla({ subsets: ["bengali"], variable: "--font-indic", preload: false });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-indic", preload: false });

/** Fonts for letters that Alegreya Sans does not have, by `script:` in contents/site/data.yaml. */
const SCRIPT_FONTS: Record<string, { variable: string }> = { Bengali: bangla, Devanagari: devanagari };

export function fontClasses(lang: Lang): string {
  const { script } = languageInfo(lang);
  const own = SCRIPT_FONTS[script];
  if (!own && script !== "Latin") throw new Error(`The script ${script} has no font yet: add one in src/lib/fonts.ts`);
  return own ? `${latin.variable} ${own.variable}` : latin.variable;
}
