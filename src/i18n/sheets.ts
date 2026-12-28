/** Words of the classroom sheets. Import it in server components only. */
import type { SheetId } from "../config/sheets.ts";
import { bnSheets } from "./bn-sheets.ts";
import { deSheets } from "./de-sheets.ts";
import { enSheets } from "./en-sheets.ts";
import { hiSheets } from "./hi-sheets.ts";
import type { Lang } from "./languages.ts";

export interface SheetText {
  title: string;
  /** For lists and search results. */
  summary: string;
  intro: string;
  /** Words in the sheet's table, in the order of "@0", "@1" and so on. */
  table?: readonly string[];
  tasks: readonly (readonly [task: string, answer: string])[];
  /** A tip for the teacher, on the page of answers. */
  teacher: string;
}
export type SheetTexts = Readonly<Record<SheetId, SheetText>>;

export const SHEET_TEXTS: Record<Lang, SheetTexts> = { en: enSheets, bn: bnSheets, de: deSheets, hi: hiSheets };
