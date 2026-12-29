/** The classroom sheets: everything that does not depend on the language, from contents/worksheets/. */
import { WORKSHEETS } from "../generated/worksheets.ts";

export type SheetId = (typeof WORKSHEETS)[number]["id"];

/** Where pupils write or draw the answer to a task. */
export type AnswerSpace =
  | { lines: number }
  | { drawing: "grid" | "plane" | "line" | "box" }
  | {
      /** "@0" stands for the first of the sheet's `table` words. */
      header: readonly string[];
      /** With the answers. Decimals have a point, which some languages turn into a comma. */
      rows: readonly (readonly string[])[];
      /** How many cells of each row are filled in for the pupils. */
      given: readonly number[];
    };

export interface Sheet {
  id: SheetId;
  ages: readonly [from: number, to: number];
  minutes: number;
  /** Name of a picture in src/lib/images, for lists and shared links. */
  picture: string;
  /** Where the code on the sheet leads, in English. */
  live: string;
  figure?: "carpet" | "koch" | "map" | "zoom";
  tasks: readonly AnswerSpace[];
}

/** Points to find on the map. */
export const MAP_POINTS = [["A", -1, 0], ["B", 0.5, 0.5], ["C", 0, 0.5], ["D", -1.5, -0.5]] as const;

export const SHEETS: readonly Sheet[] = WORKSHEETS;

export const sheetPath = (id: string) => `/classroom/${id}/`;
