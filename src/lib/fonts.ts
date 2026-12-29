import { Anek_Bangla, Anek_Devanagari, Anek_Latin } from "next/font/google";
import { languageInfo, type Lang } from "@/lib/i18n/languages";

// One family in every script, so that all languages look alike.
const latin = Anek_Latin({ subsets: ["latin"], variable: "--font-latin" });
// Not preloaded, or every page would fetch both.
const bangla = Anek_Bangla({ subsets: ["bengali"], variable: "--font-indic", preload: false });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-indic", preload: false });

/** Fonts for letters that Anek Latin does not have, by `script:` in contents/site/data.yaml. */
const SCRIPT_FONTS: Record<string, { variable: string }> = { Bengali: bangla, Devanagari: devanagari };

export function fontClasses(lang: Lang): string {
  const { script } = languageInfo(lang);
  const own = SCRIPT_FONTS[script];
  if (!own && script !== "Latin") throw new Error(`The script ${script} has no font yet: add one in src/lib/fonts.ts`);
  return own ? `${latin.variable} ${own.variable}` : latin.variable;
}
