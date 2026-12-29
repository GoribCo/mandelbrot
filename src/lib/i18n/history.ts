/** Words of the history page, from contents/history/. Import it in server components only. */
import type { MOMENTS } from "../config/history.ts";
import { TEXTS } from "../generated/texts.ts";
import type { Lang } from "./languages.ts";

export function momentText(lang: Lang, id: (typeof MOMENTS)[number]["id"]): { when: string; title: string; text: string } {
  return TEXTS[lang].moments[id];
}
