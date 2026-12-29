/**
 * Runs after `next build`. Tells out/sw.js which files to save on the first visit: every
 * page, script, style and font the site needs. They are grouped by language, so that visitors
 * save only the ones they read. Pictures and the pages of places are left out, as they are saved when seen.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { LANGUAGES } from "../src/lib/generated/site.ts";

const all = readdirSync("out", { recursive: true }).map(String).map((file) => file.replaceAll("\\", "/"));
const pages = all.filter((file) => file.endsWith("index.html") && !/^(404|_not-found|embed)\//.test(file));
/** The folder of each language but English. */
const others = LANGUAGES.slice(1).map(({ code }) => code);
const html = pages.map((file) => readFileSync(join("out", file), "utf8")).join("\n");
/** Letters that only some languages need, by a character from their part of Unicode. */
const LETTERS = { Bengali: 0x0995, Devanagari: 0x0915 };
const scripts = [...new Set(LANGUAGES.map(({ script }) => script))].filter((script) => script !== "Latin");
for (const script of scripts) if (!LETTERS[script]) throw new Error(`Add a letter of the script ${script} to scripts/write-offline-list.mjs`);
/** Fonts for those letters. Unlike the others they are not preloaded, so find them in the styles. */
const scriptFonts = new Map();
for (const file of all.filter((name) => name.endsWith(".css"))) {
  for (const [face] of readFileSync(join("out", file), "utf8").matchAll(/@font-face\s*\{[^}]+\}/g)) {
    const font = face.match(/([^/"'()]+\.woff2)/)?.[1];
    const ranges = [...(face.match(/unicode-range:([^;}]+)/i)?.[1] ?? "").matchAll(/U\+([\da-f]+)(?:-([\da-f]+))?/gi)];
    for (const [script, letter] of Object.entries(LETTERS)) {
      if (font && ranges.some(([, from, to = from]) => parseInt(from, 16) <= letter && letter <= parseInt(to, 16))) scriptFonts.set(font, script);
    }
  }
}
for (const script of scripts) {
  if (![...scriptFonts.values()].includes(script)) throw new Error(`No font found for ${script}`);
}
const fontName = (file) => file.split("/").pop();
/** Fonts come in many alphabets. The pages preload the ones they use; KaTeX's are for the formulas. */
const isNeededFont = (file) => file.endsWith(".woff2") && (/KaTeX/.test(file) || html.includes(file) || scriptFonts.has(fontName(file)));

/** Languages can share a script, and then each of them needs its font. */
function groupsOf(file) {
  const folder = file.split("/")[0];
  if (others.includes(folder)) return [folder];
  const script = scriptFonts.get(fontName(file));
  if (script) return LANGUAGES.filter((language) => language.script === script).map(({ code }) => code);
  return [/^(_next\/|icon\.svg$|favicon\.ico$)/.test(file) ? "shared" : "en"];
}

/** Files of a place's own page. There are hundreds. */
const isPlace = (file) => /(^|\/)fractals\/[^/]+\/(?!__)[^/]+\//.test(file);

const files = [
  ...pages,
  ...all.filter(
    (file) =>
      /^_next\/static\/.+\.(js|css)$/.test(file) || isNeededFont(file) ||
      /^(([a-z]{2}\/)?(?:manifest\.webmanifest|search\.json)|icon\.svg)$/.test(file) ||
      // What the router loads instead of a whole page when a link is followed.
      (/(^|\/)(index|__next\..+)\.txt$/.test(file) && !/^(404|_not-found|embed)\//.test(file)),
  ),
].filter((file) => !isPlace(file)).sort();

const hash = createHash("sha256");
const groups = Object.fromEntries(["shared", "en", ...others].map((group) => [group, { files: [], size: 0 }]));
for (const file of files) {
  const content = readFileSync(join("out", file));
  hash.update(file).update(content);
  const size = file.endsWith(".woff2") ? content.length : gzipSync(content).length;
  for (const name of groupsOf(file)) {
    groups[name].files.push(file.replace(/index\.html$/, ""));
    groups[name].size += size;
  }
}
const fill = (text, line, value) => {
  if (!text.includes(line)) throw new Error(`out/sw.js has no line "${line}"`);
  return text.replace(line, () => value);
};
let worker = readFileSync("out/sw.js", "utf8");
worker = fill(worker, 'const VERSION = "";', `const VERSION = "${hash.digest("hex").slice(0, 12)}";`);
worker = fill(worker, "const FILES = {};", `const FILES = ${JSON.stringify(Object.fromEntries(Object.entries(groups).map(([name, group]) => [name, group.files])))};`);
writeFileSync("out/sw.js", worker);
console.log(`Offline list: ${Object.entries(groups).map(([name, group]) => `${name} ${group.files.length} files, ${Math.round(group.size / 1024)} KB`).join("; ")}.`);
