/** Words of the classroom sheets, from contents/worksheets/. Import it in server components only. */
import type { SheetId } from "../config/sheets.ts";
import { TEXTS } from "../generated/texts.ts";
import type { Lang } from "./languages.ts";

export interface SheetText {
  title: string;
  /** For lists and search results. */
  summary: string;
  intro: string;
  /** Words in the sheet's table, in the order of "@0", "@1" and so on. */
  table?: readonly string[];
  tasks: readonly { task: string; answer: string }[];
  /** A tip for the teacher, on the page of answers. */
  teacher: string;
}

export function sheetText(lang: Lang, id: SheetId): SheetText {
  return TEXTS[lang].worksheets[id];
}
