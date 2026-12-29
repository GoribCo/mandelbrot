import { HISTORY_PATH } from "./history.ts";
import { PLANT_PATH, SNOWFLAKE_PATH } from "./site.ts";

/** The parts of the menu, and the pages that belong to each besides its own. */
export const SECTIONS = {
  fractals: ["/fractals/", "/gallery/"],
  explore: ["/explorer/"],
  make: ["/make/", SNOWFLAKE_PATH, PLANT_PATH],
  learn: ["/learn/", "/how-it-works/", HISTORY_PATH, "/classroom/"],
} as const;
export type Section = keyof typeof SECTIONS;
export const SECTION_IDS = Object.keys(SECTIONS) as Section[];

export function sectionOf(path: string): Section | null {
  return SECTION_IDS.find((id) => SECTIONS[id].some((start) => path.startsWith(start))) ?? null;
}
