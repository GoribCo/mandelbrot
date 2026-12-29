import { HISTORY_PATH } from "@/lib/config/history";
import { PLANT_PATH, SNOWFLAKE_PATH } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/languages";
import { plantSvg, snowflakeSvg } from "@/lib/designSvg";
import { PLANTS } from "@/lib/plant";
import { LINES } from "@/lib/snowflake";
import { explorerHref } from "@/lib/viewLink";
import { Picture } from "./Picture";

/** What the pages "Make" and "Learn" list, and the home page with them. */
export const THINGS = ["snowflake", "plant", "formula", "poster", "video", "embed"] as const;
export type Thing = (typeof THINGS)[number];
export const LESSONS = ["how", "history", "classroom"] as const;
export type Lesson = (typeof LESSONS)[number];

/** Opens the explorer at a good place, with the panel for saving. */
const saving = (...spot: Parameters<typeof explorerHref>) => `${explorerHref(...spot)}&open=save`;

export function thingText(lang: Lang, thing: Thing): { title: string; note: string; path: string } {
  const { make, makers } = UI[lang];
  switch (thing) {
    case "snowflake": return { title: makers.snowflake.heading, note: makers.snowflake.intro, path: SNOWFLAKE_PATH };
    case "plant": return { title: makers.plant.heading, note: makers.plant.intro, path: PLANT_PATH };
    case "formula": return { ...make.formula, path: `${explorerHref("own")}&open=formula` };
    case "poster": return { ...make.poster, path: saving("mandelbrot", { x: -0.748, y: 0.1, zoom: 1200, paletteId: "ember" }) };
    case "video": return { ...make.video, path: saving("mandelbrot", { x: -0.743643887037151, y: 0.13182590420533, zoom: 40000 }) };
    case "embed": return { ...make.embed, path: saving("burning-ship") };
  }
}

export function lessonText(lang: Lang, lesson: Lesson): { title: string; note: string; path: string } {
  return { ...UI[lang].learn[lesson], path: { how: "/how-it-works/", history: HISTORY_PATH, classroom: "/classroom/" }[lesson] };
}

/** Small enough to be part of the page. */
const DRAWN = {
  snowflake: snowflakeSvg({ base: "hexagon", line: LINES.koch, inwards: false, steps: 3, colours: "night" }, 480, 300),
  plant: plantSvg({ ...PLANTS.tree, steps: 7, colours: "chart" }, 480, 300),
};
const PICTURES: Record<Exclude<Thing, keyof typeof DRAWN> | Lesson, [name: string, paletteId?: string]> = {
  formula: ["mcmullen"],
  poster: ["mandelbrot-great-wheel", "ember"],
  video: ["mandelbrot-spiral-island"],
  embed: ["burning-ship"],
  how: ["julia"],
  history: ["apollonian-gasket"],
  classroom: ["sierpinski-triangle"],
};

function Named({ of }: { of: keyof typeof PICTURES }) {
  const [name, paletteId] = PICTURES[of];
  return <Picture name={name} paletteId={paletteId} alt="" sizes="(max-width: 52rem) 100vw, 50vw" />;
}

export function ThingThumb({ of }: { of: Thing }) {
  return of === "snowflake" || of === "plant" ? <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: DRAWN[of] }} /> : <Named of={of} />;
}

export function LessonThumb({ of }: { of: Lesson }) {
  return <Named of={of} />;
}
