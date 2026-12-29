import { FRACTALS, fullName } from "@/config/fractals";
import { HISTORY_PATH, MOMENTS } from "@/config/history";
import { PLACES, placePath } from "@/config/places";
import { FRACTAL_QUESTIONS, SITE_QUESTIONS, type Question } from "@/config/questions";
import { SHEETS, sheetPath } from "@/config/sheets";
import { HISTORY_TEXTS } from "@/i18n/history";
import { SHEET_TEXTS } from "@/i18n/sheets";
import { MAKER, SITE_DESCRIPTION, SITE_NAME, PLANT_PATH, SNOWFLAKE_PATH, absoluteUrl } from "@/config/site";
import { LANGUAGES, localPath } from "@/i18n/languages";

export const dynamic = "force-static";

const answers = (questions: readonly Question[]) =>
  questions.flatMap(({ question, answer }) => [`- **${question}** ${answer}`]);

/** llms.txt (llmstxt.org): a plain-text map of the site for AI tools. */
export function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Made by [${MAKER.name}](${MAKER.url}).`,
    "",
    `The site is in ${LANGUAGES.map(({ code, name }) => `[${name}](${absoluteUrl(localPath(code, "/"))})`).join(", ")}. Every page below has the same address in the other languages, with /bn, /de or /hi before its path.`,
    "",
    "## Main pages",
    "",
    `- [Home](${absoluteUrl("/")}): all 32 fractals, and how to read a chart.`,
    `- [Gallery](${absoluteUrl("/gallery/")}): ${PLACES.length} places worth seeing, each with a page of its own.`,
    `- [Explorer](${absoluteUrl("/explorer/")}): pan, zoom and recolour any of the fractals. The address keeps the view, so a link opens the same spot.`,
    `- [How it works](${absoluteUrl("/how-it-works/")}): orbits, escape, smooth colouring, Newton's method and the limits of zooming.`,
    `- [Draw your own snowflake](${absoluteUrl(SNOWFLAKE_PATH)}): draw a line and watch it grow into a fractal like the Koch snowflake.`,
    `- [Grow a fractal plant](${absoluteUrl(PLANT_PATH)}): make trees and ferns from one repeated rule.`,
    "",
    "## A short history of fractals",
    "",
    `Also a [page with pictures and sources](${absoluteUrl(HISTORY_PATH)}).`,
    "",
    ...MOMENTS.map(({ id }) => {
      const [when, title, text] = HISTORY_TEXTS.en[id];
      return `- **${when}: ${title}.** ${text.replace(/\]\((\/[^)]+)\)/g, (_, path) => `](${absoluteUrl(path)})`)}`;
    }),
    "",
    "## Classroom",
    "",
    `[Free worksheets](${absoluteUrl("/classroom/")}) to print, each with a page of answers.`,
    "",
    ...SHEETS.map(({ id, ages }) => `- [${SHEET_TEXTS.en[id].title}](${absoluteUrl(sheetPath(id))}), ages ${ages.join(" to ")}: ${SHEET_TEXTS.en[id].summary}`),
    "",
    "## Fractals",
    "",
    ...FRACTALS.flatMap((fractal) => [
      `### [${fullName(fractal)}](${absoluteUrl(`/fractals/${fractal.slug}/`)})`,
      "",
      fractal.summary,
      "",
      `Formula (TeX): \`${fractal.formula}\``,
      "",
      ...answers(FRACTAL_QUESTIONS[fractal.slug]),
      `- Places to visit: ${fractal.places.map((place) => `[${place.name}](${absoluteUrl(placePath(fractal.slug, place.id))})`).join(", ")}.`,
      "",
    ]),
    "## Common questions",
    "",
    ...answers(SITE_QUESTIONS),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
