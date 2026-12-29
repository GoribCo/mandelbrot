import { HISTORY_PATH, MOMENTS } from "@/lib/config/history";
import { INFO, INFO_IDS } from "@/lib/config/info";
import { PLACES, placePath } from "@/lib/config/places";
import { SHEETS, sheetPath } from "@/lib/config/sheets";
import { UI, fractalsIn } from "@/lib/i18n";
import { momentText } from "@/lib/i18n/history";
import { sheetText } from "@/lib/i18n/sheets";
import { MAKER, SITE_NAME, PLANT_PATH, SNOWFLAKE_PATH, absoluteUrl } from "@/lib/config/site";
import { LANGUAGES, OTHER_LANGS, localPath } from "@/lib/i18n/languages";
import type { Question } from "@/lib/i18n/types";

export const dynamic = "force-static";

const answers = (questions: readonly Question[]) =>
  questions.flatMap(({ question, answer }) => [`- **${question}** ${answer}`]);

const OR = new Intl.ListFormat("en-GB", { type: "disjunction" });

/** llms.txt (llmstxt.org): a plain-text map of the site for AI tools. */
export function GET() {
  const fractals = fractalsIn("en");
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${UI.en.description}`,
    "",
    `Made by [${MAKER.name}](${MAKER.url}).`,
    "",
    `The site is in ${LANGUAGES.map(({ code, name }) => `[${name}](${absoluteUrl(localPath(code, "/"))})`).join(", ")}. Every page below has the same address in the other languages, with ${OR.format(OTHER_LANGS.map((code) => `/${code}`))} before its path.`,
    "",
    "## Main pages",
    "",
    `- [Home](${absoluteUrl("/")}): a live chart, the families of fractals and the place of the day.`,
    `- [Fractals](${absoluteUrl("/fractals/")}): all ${fractals.length} fractals, in families.`,
    `- [Gallery](${absoluteUrl("/gallery/")}): ${PLACES.length} places worth seeing, each with a page of its own.`,
    `- [Explorer](${absoluteUrl("/explorer/")}): pan, zoom and recolour any of the fractals, or type a formula of your own such as z^3 + c/z. The address keeps the view, so a link opens the same spot.`,
    `- [Make something](${absoluteUrl("/make/")}): snowflakes, plants, fractals from your own formula, posters, zoom videos and live fractals for other websites.`,
    `- [Learn how it works](${absoluteUrl("/learn/")}): the way in to the pages below, and how to read a chart.`,
    `- [How it works](${absoluteUrl("/how-it-works/")}): orbits, escape, smooth colouring, Newton's method and the limits of zooming.`,
    `- [Draw your own snowflake](${absoluteUrl(SNOWFLAKE_PATH)}): draw a line and watch it grow into a fractal like the Koch snowflake.`,
    `- [Grow a fractal plant](${absoluteUrl(PLANT_PATH)}): make trees and ferns from one repeated rule.`,
    ...INFO_IDS.map((id) => `- [${UI.en[id].heading}](${absoluteUrl(INFO[id].path)}): ${UI.en[id].intro}`),
    "",
    "## A short history of fractals",
    "",
    `Also a [page with pictures and sources](${absoluteUrl(HISTORY_PATH)}).`,
    "",
    ...MOMENTS.map(({ id }) => {
      const { when, title, text } = momentText("en", id);
      return `- **${when}: ${title}.** ${text.replace(/\]\((\/[^)]+)\)/g, (_, path) => `](${absoluteUrl(path)})`)}`;
    }),
    "",
    "## Classroom",
    "",
    `[Free worksheets](${absoluteUrl("/classroom/")}) to print, each with a page of answers.`,
    "",
    ...SHEETS.map(({ id, ages }) => `- [${sheetText("en", id).title}](${absoluteUrl(sheetPath(id))}), ages ${ages.join(" to ")}: ${sheetText("en", id).summary}`),
    "",
    "## Fractals",
    "",
    ...fractals.flatMap((fractal) => [
      `### [${fractal.full}](${absoluteUrl(`/fractals/${fractal.slug}/`)})`,
      "",
      fractal.summary,
      "",
      `Formula (TeX): \`${fractal.formula}\``,
      "",
      ...answers(fractal.questions),
      `- Places to visit: ${fractal.places.map((place) => `[${place.name}](${absoluteUrl(placePath(fractal.slug, place.id))})`).join(", ")}.`,
      "",
    ]),
    "## Common questions",
    "",
    ...answers(UI.en.questions),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
